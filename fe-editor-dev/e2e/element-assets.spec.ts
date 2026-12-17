import { type APIRequestContext, expect, type Page, request, test } from '@playwright/test';

/**
 * Drives the pattern, vector and font pages against the real API. They share
 * createElementAssetHooks, whose library and collection lists broke only in a
 * React Compiler build, so run this against `pnpm build && pnpm start` too.
 * Every library it makes is named with PREFIX and deleted again in afterAll.
 */

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'https://api.makeitpod.net';
const APP_URL = process.env.BASE_URL || 'http://localhost:3000';
const PREFIX = `e2e-${Date.now().toString(36)}`;

const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
);
const SVG = Buffer.from(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect width="10" height="10"/></svg>',
);

type Module = 'pattern' | 'vector' | 'font';

interface Seeded {
  libraryId: number;
  libraryName: string;
  collectionId: number;
  collectionName: string;
  itemName?: string;
}

const MODULES: Array<{
  type: Module;
  fit: 'object-cover' | 'object-contain';
  file?: { name: string; mimeType: string; buffer: Buffer };
}> = [
  {
    type: 'pattern',
    fit: 'object-cover',
    file: { name: 'tile.png', mimeType: 'image/png', buffer: PNG },
  },
  {
    type: 'vector',
    fit: 'object-contain',
    file: { name: 'shape.svg', mimeType: 'image/svg+xml', buffer: SVG },
  },
  { type: 'font', fit: 'object-contain' },
];

let api: APIRequestContext;
let token: string;
const seeded = new Map<Module, Seeded>();

const data = async <T>(response: Awaited<ReturnType<APIRequestContext['get']>>) => {
  expect(response.ok(), `${response.url()} -> ${response.status()}`).toBeTruthy();
  return (await response.json()).data as T;
};

const seed = async ({ type, file }: (typeof MODULES)[number]): Promise<Seeded> => {
  const libraryName = `${PREFIX} ${type} library`;
  const collectionName = `${PREFIX} ${type} collection`;
  const library = await data<{ id: number }>(
    await api.post('/api/libraries/create', { data: { name: libraryName, type } }),
  );
  const { collection } = await data<{ collection: { id: number } }>(
    await api.post(`/api/libraries/${library.id}/collections/create`, {
      data: { name: collectionName },
    }),
  );
  const result: Seeded = {
    libraryId: library.id,
    libraryName,
    collectionId: collection.id,
    collectionName,
  };
  if (!file) return result;

  const [media] = await data<Array<{ id: number }>>(
    await api.post(`/api/upload/${type}s/bulk`, { multipart: { files: file } }),
  );
  const itemName = `${PREFIX} ${type} item`;
  await data(
    await api.post(`/api/libraries/${library.id}/collections/${collection.id}/${type}s/create`, {
      data: { [`${type}s`]: [{ name: itemName, mediaId: media.id }] },
    }),
  );
  return { ...result, itemName };
};

const seededFor = (type: Module) => {
  const entry = seeded.get(type);
  if (!entry) throw new Error(`beforeAll did not seed ${type}`);
  return entry;
};

/** The previews drawn inside the card whose title is `name`, with their fit class. */
const cardPreviews = (page: Page, name: string) =>
  page.evaluate((title) => {
    const link = [...document.querySelectorAll('[data-card-primary]')].find(
      (node) => node.textContent?.trim() === title,
    );
    let card = link?.parentElement ?? null;
    while (card && !card.querySelector('img')) card = card.parentElement;
    return [...(card?.querySelectorAll('img') ?? [])].map(
      (img) => img.className.match(/object-(cover|contain)/)?.[0] ?? '',
    );
  }, name);

const searchGroup = (page: Page, title: string) =>
  page.locator('section').filter({ has: page.getByRole('heading', { name: title, exact: true }) });

test.describe.configure({ mode: 'serial' });

test.beforeAll(async () => {
  const shopDomain = process.env.TEST_SHOP_DOMAIN;
  const password = process.env.TEST_PASSWORD;
  test.skip(!shopDomain || !password, 'TEST_SHOP_DOMAIN and TEST_PASSWORD are needed');

  const login = await request.newContext({ baseURL: API_URL });
  const session = await data<{ accessToken: string }>(
    await login.post('/api/auth/login', { data: { shopDomain, password } }),
  );
  await login.dispose();

  token = session.accessToken;
  api = await request.newContext({
    baseURL: API_URL,
    extraHTTPHeaders: { Authorization: `Bearer ${token}` },
  });
  for (const module of MODULES) seeded.set(module.type, await seed(module));
});

test.afterAll(async () => {
  if (!api) return;
  for (const { libraryId } of seeded.values()) {
    await api.delete(`/api/libraries/delete/${libraryId}`);
  }
  await api.dispose();
});

let pageErrors: string[] = [];

test.beforeEach(async ({ context, page }) => {
  await context.addCookies([{ name: 'SESSION', value: token, url: APP_URL }]);
  pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
});

test.afterEach(() => {
  expect(pageErrors, 'uncaught errors in the page').toEqual([]);
});

for (const { type, fit, file } of MODULES) {
  test.describe(type, () => {
    test('the root page lists the library with its previews', async ({ page }) => {
      const { libraryName } = seededFor(type);
      await page.goto(`/assets/${type}`);

      await expect(page.getByRole('link', { name: libraryName, exact: true })).toBeVisible();
      await expect(page.getByText('Application error')).toHaveCount(0);
      if (file) {
        await expect.poll(() => cardPreviews(page, libraryName)).toEqual([fit]);
      }
    });

    test('the library page lists the collection with its item count', async ({ page }) => {
      const { libraryId, libraryName, collectionName } = seededFor(type);
      await page.goto(`/assets/${type}/${libraryId}`);

      await expect(page.getByRole('link', { name: collectionName, exact: true })).toBeVisible();
      await expect(
        page.getByText(file ? `1 ${type}` : `0 ${type}s`, { exact: true }),
      ).toBeVisible();
      await expect(page.getByText(libraryName).first()).toBeVisible();
      if (file) {
        await expect.poll(() => cardPreviews(page, collectionName)).toEqual([fit]);
      }
    });

    test('the collection page lists its items', async ({ page }) => {
      const { libraryId, collectionId, collectionName, itemName } = seededFor(type);
      await page.goto(`/assets/${type}/${libraryId}/collection/${collectionId}`);

      await expect(page.getByText(collectionName).first()).toBeVisible();
      if (itemName) await expect(page.getByText(itemName, { exact: true })).toBeVisible();
    });

    test('searching finds the library at the root and the collection inside it', async ({
      page,
    }) => {
      const { libraryId, libraryName, collectionName } = seededFor(type);

      await page.goto(`/assets/${type}`);
      await page.getByPlaceholder(/^Search/).fill(PREFIX);
      const libraries = searchGroup(page, 'Libraries');
      await expect(libraries.getByText(libraryName, { exact: true })).toBeVisible();
      await expect(libraries.getByText(/1 collection/)).toBeVisible();

      await page.goto(`/assets/${type}/${libraryId}`);
      await page.getByPlaceholder(/^Search/).fill(PREFIX);
      const collections = searchGroup(page, 'Collections');
      await expect(collections.getByText(collectionName, { exact: true })).toBeVisible();
      await expect(
        collections.getByText(file ? `1 ${type}` : `0 ${type}s`, { exact: true }),
      ).toBeVisible();
    });
  });
}
