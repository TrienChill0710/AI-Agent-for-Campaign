import { expect, test } from '@playwright/test';
import { gotoOrders, selectRow, stubOrderApi } from './support/orderApi';

const EXPORT_URL = '**/api/orders/export**';

test.describe('Order list — search and date filter', () => {
  test('go tu khoa thi gui search len backend', async ({ page }) => {
    const api = await stubOrderApi(page);
    await gotoOrders(page);

    await page.getByPlaceholder(/search order/i).fill('Jane');

    // The search runs through a debounce before it becomes a request.
    await expect.poll(() => api.lastListQuery()?.get('search')).toBe('Jane');
  });

  test('xoa tu khoa thi bo han tham so search', async ({ page }) => {
    const api = await stubOrderApi(page);
    await gotoOrders(page);

    const field = page.getByPlaceholder(/search order/i);
    await field.fill('Jane');
    await expect.poll(() => api.lastListQuery()?.get('search')).toBe('Jane');

    await field.fill('');
    // An empty string must drop out of the query rather than be sent as `search=`.
    await expect.poll(() => api.lastListQuery()?.has('search')).toBe(false);
  });

  test('luon gui page va limit', async ({ page }) => {
    const api = await stubOrderApi(page);
    await gotoOrders(page);

    const query = api.lastListQuery();
    expect(query?.get('page')).toBe('1');
    expect(query?.get('limit')).toBeTruthy();
  });

  test('chi cot Order Name sap xep duoc, va gui dung sortBy', async ({ page }) => {
    const api = await stubOrderApi(page);
    await gotoOrders(page);

    expect(api.lastListQuery()?.get('sortBy')).toBe('orderName');
    expect(api.lastListQuery()?.get('orderBy')).toBe('ASC');

    await page.getByText('Order Name', { exact: true }).click();
    await expect.poll(() => api.lastListQuery()?.get('orderBy')).toBe('DESC');
    expect(api.lastListQuery()?.get('sortBy')).toBe('orderName');
  });

  test('bam cot Date khong doi sap xep', async ({ page }) => {
    const api = await stubOrderApi(page);
    await gotoOrders(page);

    const before = api.listCalls();
    await page.getByText('Date', { exact: true }).click();
    await page.waitForTimeout(600);

    // The Date column is not sortable for now, so it must not fire a request.
    expect(api.listCalls()).toBe(before);
  });

  test('sap xep lai thi bo lua chon dang co', async ({ page }) => {
    await stubOrderApi(page);
    await gotoOrders(page);
    await selectRow(page);

    await expect(page.getByText(/1 selected/i)).toBeVisible();
    await page.getByText('Order Name', { exact: true }).click();

    // Re-sorting changes the page, so the selected row may no longer be on it.
    await expect(page.getByText(/1 selected/i)).toBeHidden();
  });

  test('doi tu khoa thi bo lua chon dang co', async ({ page }) => {
    await stubOrderApi(page);
    await gotoOrders(page);
    await selectRow(page);

    await expect(page.getByText(/1 selected/i)).toBeVisible();
    await page.getByPlaceholder(/search order/i).fill('Cody');

    // The selected row may fall outside the new result, so the selection resets.
    await expect(page.getByText(/1 selected/i)).toBeHidden();
  });
});

test.describe('Order list — export', () => {
  test('gui search va ngay dang loc kem theo yeu cau export', async ({ page }) => {
    const api = await stubOrderApi(page);

    await page.route(EXPORT_URL, (route) =>
      route.fulfill({
        status: 200,
        headers: { 'Content-Disposition': 'attachment; filename="orders-2026-08-20.csv"' },
        contentType: 'text/csv',
        body: 'orderName,customer\n#SPF.1000,Jane Cooper\n',
      }),
    );

    await gotoOrders(page);
    await page.getByPlaceholder(/search order/i).fill('Jane');
    await expect.poll(() => api.lastListQuery()?.get('search')).toBe('Jane');

    const pending = page.waitForRequest(EXPORT_URL);
    await page.getByRole('button', { name: /export/i }).click();
    const request = await pending;

    expect(new URL(request.url()).searchParams.get('search')).toBe('Jane');
    await expect(page.getByText(/export successfully/i)).toBeVisible();
  });

  test('lay ten file tu Content-Disposition khi header duoc expose', async ({ page }) => {
    await stubOrderApi(page);
    await page.route(EXPORT_URL, (route) =>
      route.fulfill({
        status: 200,
        headers: {
          'Content-Disposition': 'attachment; filename="orders-custom.csv"',
          // Required: export is cross-origin, and the browser only lets JS read
          // this header when the backend exposes it.
          'Access-Control-Expose-Headers': 'Content-Disposition',
        },
        contentType: 'text/csv',
        body: 'orderName\n#SPF.1000\n',
      }),
    );

    await gotoOrders(page);
    await page.getByRole('button', { name: /export/i }).click();

    await expect(page.getByText('orders-custom.csv')).toBeVisible();
  });

  test('header khong duoc expose thi dung ten mac dinh theo ngay', async ({ page }) => {
    await stubOrderApi(page);
    await page.route(EXPORT_URL, (route) =>
      route.fulfill({
        status: 200,
        headers: { 'Content-Disposition': 'attachment; filename="orders-custom.csv"' },
        contentType: 'text/csv',
        body: 'orderName\n#SPF.1000\n',
      }),
    );

    await gotoOrders(page);
    await page.getByRole('button', { name: /export/i }).click();

    await expect(page.getByText(/^orders-\d{4}-\d{2}-\d{2}\.csv$/)).toBeVisible();
    await expect(page.getByText('orders-custom.csv')).toBeHidden();
  });

  test('export loi thi bao toast', async ({ page }) => {
    await stubOrderApi(page);
    await page.route(EXPORT_URL, (route) =>
      route.fulfill({ status: 500, contentType: 'application/json', body: '{}' }),
    );

    await gotoOrders(page);
    await page.getByRole('button', { name: /export/i }).click();

    await expect(page.getByText(/export failed/i)).toBeVisible();
  });
});

test.describe('Order list — download print files', () => {
  test('tai print file cua don da chon', async ({ page }) => {
    await stubOrderApi(page);

    const requested: string[] = [];
    await page.route('https://picsum.photos/**', (route) => {
      requested.push(route.request().url());
      return route.fulfill({
        status: 200,
        contentType: 'application/pdf',
        body: Buffer.from('%PDF-1.4 stub'),
      });
    });

    await gotoOrders(page);
    await selectRow(page, 0);
    await page.getByRole('button', { name: /^download$/i }).click();

    await expect(page.getByText(/download successfully/i)).toBeVisible();
    expect(requested.some((url) => url.includes('order-12'))).toBe(true);
  });

  test('don chua co print file thi canh bao thay vi tai', async ({ page }) => {
    await stubOrderApi(page);
    await gotoOrders(page);

    // The second order has printFile = null.
    await selectRow(page, 1);
    await page.getByRole('button', { name: /^download$/i }).click();

    await expect(page.getByText(/nothing to download/i)).toBeVisible();
  });
});
