import {
  type APIRequestContext,
  type BrowserContext,
  expect,
  type Page,
  request,
  test,
} from '@playwright/test';

/**
 * Drives the character pages against the real API. Every record it makes is
 * named with PREFIX, and afterAll deletes all of them again, so the test shop
 * ends up as it started.
 */

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'https://api.makeitpod.net';
const APP_URL = process.env.BASE_URL || 'http://localhost:3000';
const PREFIX = `e2e-${Date.now().toString(36)}`;

// A 1x1 PNG, the smallest picture the upload endpoint accepts.
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
);

interface Entry {
  id: number;
  type: 'FOLDER' | 'CHARACTER';
  name: string;
  folderId?: number | null;
  thumbnailMedia?: { id: number } | null;
  tags?: Array<{ id: number; name: string }>;
}

let api: APIRequestContext;
let token: string;

const data = async <T>(response: Awaited<ReturnType<APIRequestContext['get']>>) => {
  expect(response.ok(), `${response.url()} -> ${response.status()}`).toBeTruthy();
  return (await response.json()).data as T;
};

interface Presigned {
  mediaId: number;
  uploadUrl: string;
  method: string;
  headers: Record<string, string | number>;
}

const uploadPictures = async (count: number) => {
  const presigned = await data<Presigned[]>(
    await api.post('/api/upload/presign', {
      data: {
        kind: 'character',
        files: Array.from({ length: count }, (_, index) => ({
          fileName: `${PREFIX}-${index}.png`,
          contentType: 'image/png',
          fileSize: PNG.length,
        })),
      },
    }),
  );
  for (const item of presigned) {
    const stored = await fetch(item.uploadUrl, {
      method: item.method,
      headers: Object.fromEntries(
        Object.entries(item.headers).map(([name, value]) => [name, String(value)]),
      ),
      body: PNG,
    });
    expect(stored.ok, `storage PUT -> ${stored.status}`).toBeTruthy();
  }
  return presigned.map((item) => ({ id: item.mediaId }));
};

const createFolder = async (name: string) =>
  data<Entry>(await api.post('/api/characters/folder/create', { data: { name } }));

const createCharacters = async (names: string[], folderId: number | null = null) => {
  const media: Array<{ id: number }> = [];
  for (const _ of names) media.push(...(await uploadPictures(1)));
  return data<Entry[]>(
    await api.post('/api/characters/create', {
      data: {
        ...(folderId === null ? {} : { folderId }),
        characters: names.map((name, index) => ({ name, mediaId: media[index].id })),
      },
    }),
  );
};

const rootEntries = async (search = PREFIX) =>
  (
    await data<{ data: Entry[] }>(
      await api.get('/api/characters/list', { params: { search, limit: 100 } }),
    )
  ).data;

const folderEntries = async (folderId: number) =>
  (
    await data<{ data: Entry[] }>(
      await api.get(`/api/characters/folder/${folderId}/characters`, { params: { limit: 100 } }),
    )
  ).data;

const signIn = async (context: BrowserContext) => {
  await context.addCookies([{ name: 'SESSION', value: token, url: APP_URL }]);
};

const cardMenu = async (page: Page, name: string, action: string) => {
  await page.getByText(name, { exact: true }).first().hover();
  await page
    .getByRole('button', { name: `Actions for ${name}` })
    .first()
    .click();
  await page.getByRole('menuitem', { name: action }).click();
};

const rename = async (page: Page, from: string, to: string) => {
  await cardMenu(page, from, 'Rename');
  const field = page.getByPlaceholder('Enter name...');
  await field.fill(to);
  await field.press('Enter');
};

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
});

test.afterAll(async () => {
  if (!api) return;
  const leftovers = await rootEntries();
  const folders = leftovers.filter((entry) => entry.type === 'FOLDER').map((entry) => entry.id);
  const characters = leftovers
    .filter((entry) => entry.type === 'CHARACTER')
    .map((entry) => entry.id);
  if (folders.length) await api.delete('/api/characters/folder/delete', { data: { ids: folders } });
  if (characters.length) await api.delete('/api/characters/delete', { data: { ids: characters } });

  const tags = await data<{ data: Array<{ id: number }> }>(
    await api.get('/api/tags/list', { params: { search: PREFIX, limit: 100 } }),
  );
  for (const tag of tags.data) await api.delete(`/api/tags/delete/${tag.id}`);
  await api.dispose();
});

test.beforeEach(async ({ context }) => {
  await signIn(context);
});

const addMenu = async (page: Page, item: string) => {
  await page.getByRole('button', { name: 'Add' }).click();
  await page.getByRole('menuitem', { name: item }).click();
};

test('creating a folder from the Add menu', async ({ page }) => {
  await page.goto('/assets/character');

  await addMenu(page, 'New folder');
  const field = page.getByPlaceholder('Enter name...');
  await field.fill(`${PREFIX} Created folder`);
  await field.press('Enter');

  await expect(page.getByText(`${PREFIX} Created folder`, { exact: true })).toBeVisible();
  await expect
    .poll(async () => (await rootEntries(`${PREFIX} Created folder`)).map((entry) => entry.type))
    .toEqual(['FOLDER']);
});

test('the root page lists folders and loose characters from the API', async ({ page }) => {
  const folder = await createFolder(`${PREFIX} Grove`);
  await createCharacters([`${PREFIX} Mage`], folder.id);
  await createCharacters([`${PREFIX} Warrior`]);

  await page.goto('/assets/character');

  await expect(page.getByText(`${PREFIX} Grove`, { exact: true })).toBeVisible();
  await expect(page.getByText(`${PREFIX} Warrior`, { exact: true })).toBeVisible();
  await expect(page.getByText(`${PREFIX} Mage`, { exact: true })).toHaveCount(0);
});

type CardKind = 'folder' | 'item';

const rootCardKinds = (page: Page) =>
  page
    .locator('.asset-grid-scope .grid')
    .first()
    .evaluate((grid) =>
      [...grid.children].map((card) =>
        card.querySelector('a[href^="/assets/character/"]') ? 'folder' : 'item',
      ),
    ) as Promise<CardKind[]>;

const skeletonKinds = (page: Page) =>
  page
    .getByRole('status', { name: 'Loading' })
    .locator('.grid')
    .evaluate((grid) =>
      [...grid.children].map((cell) => (cell.querySelector('svg') ? 'folder' : 'item')),
    ) as Promise<CardKind[]>;

const reloadWithSlowList = async (page: Page) => {
  await page.route('**/api/characters/list**', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 2_500));
    await route.continue();
  });
  await page.reload();
  const kinds = await skeletonKinds(page);
  await expect(page.getByRole('status', { name: 'Loading' })).toHaveCount(0, { timeout: 15_000 });
  await page.unrouteAll({ behavior: 'ignoreErrors' });
  return kinds;
};

test('the root skeleton shows folders and characters in the order the list last had', async ({
  page,
}) => {
  const folder = await createFolder(`${PREFIX} Skeleton folder`);
  await createCharacters([`${PREFIX} Skeleton character`]);
  await page.goto('/assets/character');
  await expect(page.getByText(`${PREFIX} Skeleton character`, { exact: true })).toBeVisible();
  const loaded = (await rootCardKinds(page)).slice(0, 20);
  expect(loaded).toContain('folder');
  expect(loaded).toContain('item');

  expect(await reloadWithSlowList(page)).toEqual(loaded);
  expect((await rootCardKinds(page)).slice(0, 20)).toEqual(loaded);

  await api.delete('/api/characters/folder/delete', { data: { ids: [folder.id] } });
  expect(await reloadWithSlowList(page)).toEqual(loaded);
  const afterDelete = (await rootCardKinds(page)).slice(0, 20);
  expect(afterDelete).not.toEqual(loaded);

  expect(await reloadWithSlowList(page)).toEqual(afterDelete);
});

test('renaming a folder and a character is saved', async ({ page }) => {
  const folder = await createFolder(`${PREFIX} Old folder`);
  const [character] = await createCharacters([`${PREFIX} Old character`]);
  await page.goto('/assets/character');

  await rename(page, `${PREFIX} Old folder`, `${PREFIX} New folder`);
  await expect(page.getByText(`${PREFIX} New folder`, { exact: true })).toBeVisible();
  await rename(page, `${PREFIX} Old character`, `${PREFIX} New character`);
  await expect(page.getByText(`${PREFIX} New character`, { exact: true })).toBeVisible();

  await expect
    .poll(
      async () => (await data<Entry>(await api.get(`/api/characters/folder/${folder.id}`))).name,
    )
    .toBe(`${PREFIX} New folder`);
  await expect
    .poll(async () => (await data<Entry>(await api.get(`/api/characters/${character.id}`))).name)
    .toBe(`${PREFIX} New character`);
});

test('duplicating a character adds a copy', async ({ page }) => {
  await createCharacters([`${PREFIX} Archer`]);
  await page.goto('/assets/character');

  const before = (await rootEntries(`${PREFIX} Archer`)).length;
  await cardMenu(page, `${PREFIX} Archer`, 'Duplicate');

  await expect.poll(async () => (await rootEntries(`${PREFIX} Archer`)).length).toBe(before + 1);
});

test('moving a character into a folder and back home', async ({ page }) => {
  const folder = await createFolder(`${PREFIX} Den`);
  const [character] = await createCharacters([`${PREFIX} Rogue`]);
  await page.goto('/assets/character');

  await cardMenu(page, `${PREFIX} Rogue`, 'Move');
  await page.getByRole('button', { name: new RegExp(`${PREFIX} Den`) }).click();
  await page.getByRole('button', { name: 'Move to library' }).click();

  await expect
    .poll(async () => (await folderEntries(folder.id)).map((entry) => entry.id))
    .toContain(character.id);
  await expect(page.getByText(`${PREFIX} Rogue`, { exact: true })).toHaveCount(0);

  await page.goto(`/assets/character/${folder.id}`);
  await expect(page.getByText(`${PREFIX} Rogue`, { exact: true })).toBeVisible();
  await cardMenu(page, `${PREFIX} Rogue`, 'Move');
  await page.getByRole('button', { name: /Home/ }).click();
  await page.getByRole('button', { name: 'Move to library' }).click();

  await expect
    .poll(
      async () => (await data<Entry>(await api.get(`/api/characters/${character.id}`))).folderId,
    )
    .toBeNull();
});

test('tagging a character from the info panel', async ({ page }) => {
  const [character] = await createCharacters([`${PREFIX} Bard`]);
  const tagName = `${PREFIX}-tag`;
  await page.goto('/assets/character');

  await cardMenu(page, `${PREFIX} Bard`, 'View information');
  await page.getByRole('button', { name: 'Add tag' }).click();
  await page.getByPlaceholder('Search for an option').fill(tagName);
  await page.getByRole('button', { name: `Create ${tagName}` }).click();

  await expect
    .poll(async () =>
      (await data<Entry>(await api.get(`/api/characters/${character.id}`))).tags?.map(
        (tag) => tag.name,
      ),
    )
    .toContain(tagName);
});

test('sorting and searching ask the API', async ({ page }) => {
  await createCharacters([`${PREFIX} Zed`, `${PREFIX} Ann`]);
  await page.goto('/assets/character');
  await expect(page.getByText(`${PREFIX} Zed`, { exact: true })).toBeVisible();

  const sorted = page.waitForRequest(
    (req) =>
      req.url().includes('/api/characters/list') &&
      req.url().includes('orderBy=name') &&
      req.url().includes('orderDirection=ASC'),
  );
  await page.getByRole('button', { name: /Sort by/ }).click();
  await page.getByRole('menuitemradio', { name: 'Name (A → Z)' }).click();
  await sorted;

  const searched = page.waitForRequest(
    (req) => req.url().includes('/api/characters/list') && req.url().includes(`search=${PREFIX}`),
  );
  await page.getByRole('searchbox').fill(`${PREFIX} Ann`);
  await searched;
});

test('deleting a character and a folder removes them', async ({ page }) => {
  const folder = await createFolder(`${PREFIX} Crypt`);
  const [inner] = await createCharacters([`${PREFIX} Ghost`], folder.id);
  const [character] = await createCharacters([`${PREFIX} Knight`]);
  await page.goto('/assets/character');

  await cardMenu(page, `${PREFIX} Knight`, 'Delete');
  await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click();
  await expect
    .poll(async () => (await api.get(`/api/characters/${character.id}`)).status())
    .toBe(404);

  await cardMenu(page, `${PREFIX} Crypt`, 'Delete');
  await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click();
  await expect
    .poll(async () => (await api.get(`/api/characters/folder/${folder.id}`)).status())
    .toBe(404);
  expect((await api.get(`/api/characters/${inner.id}`)).status()).toBe(404);
});
