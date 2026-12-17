import { expect, type Route, test } from '@playwright/test';
import { gotoOrders, selectRow, selectWholePage, stubOrderApi } from './support/orderApi';

const REGENERATE_URL = '**/api/orders/print-files/regenerate';

test.describe('Regenerate print files', () => {
  test('gui dung endpoint va body theo lua chon', async ({ page }) => {
    await stubOrderApi(page);
    await page.route(REGENERATE_URL, (route: Route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: [{ id: 12, printFile: 'https://cdn.example/12.pdf' }],
          message: 'Success',
          timestamp: '2026-08-20T18:35:39.433Z',
        }),
      }),
    );

    await gotoOrders(page);
    await selectRow(page);

    const pending = page.waitForRequest('**/api/orders/print-files/regenerate');
    await page.getByRole('button', { name: /regenerate/i }).click();
    const request = await pending;

    expect(request.method()).toBe('POST');
    expect(JSON.parse(request.postData() ?? '{}')).toEqual({ orderIds: [12] });
  });

  test('chon het ket qua thi gui isSelectedAll', async ({ page }) => {
    await stubOrderApi(page);
    await page.route(REGENERATE_URL, (route: Route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: [{ id: 12, printFile: 'https://cdn.example/12.pdf' }],
          message: 'Success',
          timestamp: '',
        }),
      }),
    );

    await gotoOrders(page);
    await selectWholePage(page);

    const pending = page.waitForRequest('**/api/orders/print-files/regenerate');
    await page.getByRole('button', { name: /regenerate/i }).click();
    const request = await pending;

    expect(JSON.parse(request.postData() ?? '{}')).toEqual({ isSelectedAll: true });
  });

  test('con trang khac thi khong gui isSelectedAll du da tick het trang', async ({ page }) => {
    // 2 dong tren man hinh nhung ket qua co 40 don: tick header chi la 1 trang.
    await stubOrderApi(page, 40);
    await page.route(REGENERATE_URL, (route: Route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: [{ id: 12, printFile: 'https://cdn.example/12.pdf' }],
          message: 'Success',
          timestamp: '',
        }),
      }),
    );

    await gotoOrders(page);
    await selectWholePage(page);

    const pending = page.waitForRequest('**/api/orders/print-files/regenerate');
    await page.getByRole('button', { name: /regenerate/i }).click();
    const request = await pending;

    expect(JSON.parse(request.postData() ?? '{}')).toEqual({ orderIds: [12, 13] });
  });

  test('thanh cong thi mo modal ket qua', async ({ page }) => {
    await stubOrderApi(page);
    await page.route(REGENERATE_URL, (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: [{ id: 12, printFile: 'https://cdn.example/12.pdf' }],
          message: 'Success',
          timestamp: '',
        }),
      }),
    );

    await gotoOrders(page);
    await selectRow(page);
    await page.getByRole('button', { name: /regenerate/i }).click();

    await expect(page.getByText(/print files regenerated/i)).toBeVisible();
    // So don hien thi lay tu response, khong phai tu so dong da tick.
    await expect(page.getByText(/for 1 orders/i)).toBeVisible();
  });

  test('loi API thi bao toast va dong modal', async ({ page }) => {
    await stubOrderApi(page);
    await page.route(REGENERATE_URL, (route) =>
      route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify({ message: 'Internal error' }),
      }),
    );

    await gotoOrders(page);
    await selectRow(page);
    await page.getByRole('button', { name: /regenerate/i }).click();

    await expect(page.getByText(/regenerate failed/i)).toBeVisible();
    await expect(page.getByText(/print files regenerated/i)).toBeHidden();
  });

  test('chi goi API dung mot lan', async ({ page }) => {
    await stubOrderApi(page);

    let calls = 0;
    await page.route(REGENERATE_URL, (route) => {
      calls += 1;
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: [{ id: 12, printFile: 'https://cdn.example/12.pdf' }],
          message: 'Success',
          timestamp: '',
        }),
      });
    });

    await gotoOrders(page);
    await selectRow(page);
    await page.getByRole('button', { name: /regenerate/i }).click();
    await expect(page.getByText(/print files regenerated/i)).toBeVisible();
    await page.waitForTimeout(1000);

    expect(calls).toBe(1);
  });

  test('sau khi thanh cong thi tai lai danh sach don', async ({ page }) => {
    const api = await stubOrderApi(page);
    await page.route(REGENERATE_URL, (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: [{ id: 12, printFile: 'https://cdn.example/12.pdf' }],
          message: 'Success',
          timestamp: '',
        }),
      }),
    );

    await gotoOrders(page);
    const before = api.listCalls();

    await selectRow(page);
    await page.getByRole('button', { name: /regenerate/i }).click();
    await expect(page.getByText(/print files regenerated/i)).toBeVisible();

    // Cac URL print file trong danh sach da cu sau khi backend dung lai.
    await expect.poll(() => api.listCalls()).toBeGreaterThan(before);
  });

  test('tai file tu URL do API tra ve', async ({ page }) => {
    await stubOrderApi(page);
    await page.route(REGENERATE_URL, (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: [{ id: 12, printFile: 'https://cdn.example/12.pdf' }],
          message: 'Success',
          timestamp: '',
        }),
      }),
    );

    let downloaded: string | null = null;
    await page.route('https://cdn.example/**', (route) => {
      downloaded = route.request().url();
      return route.fulfill({
        status: 200,
        contentType: 'application/pdf',
        body: Buffer.from('%PDF-1.4 stub'),
      });
    });

    await gotoOrders(page);
    await selectRow(page);
    await page.getByRole('button', { name: /regenerate/i }).click();
    await expect(page.getByText(/print files regenerated/i)).toBeVisible();
    // Toolbar cung co nut Download, nen phai gioi han trong dialog.
    await page
      .getByRole('dialog')
      .getByRole('button', { name: /^download$/i })
      .click();

    await expect.poll(() => downloaded).toBe('https://cdn.example/12.pdf');
  });
});
