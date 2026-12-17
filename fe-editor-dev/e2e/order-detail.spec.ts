import { expect, type Page, test } from '@playwright/test';
import { gotoOrders, stubOrderApi } from './support/orderApi';

/** Full detail payload, shaped like the /api/orders/{id} contract. */
const ORDER_DETAIL = {
  id: 12,
  shopifyOrderId: '5001',
  orderGid: 'gid://shopify/Order/5001',
  orderName: '#SPF.1000',
  isMakeitOrder: true,
  printFile: 'https://picsum.photos/seed/order-12/400',
  email: 'orders@example.com',
  customer: {
    name: 'Jane Cooper',
    displayName: 'Jane Cooper',
    email: 'jane@example.com',
    phone: '+84 912 345 678',
  },
  shippingAddress: {
    address1: '12 Nguyen Hue',
    address2: 'Floor 4',
    city: 'Ho Chi Minh',
    province: 'HCM',
    zip: '700000',
    country: 'Vietnam',
  },
  orderCreatedAt: '2026-08-01T10:00:00Z',
  items: [
    {
      id: 1,
      shopifyLineItemId: '9001',
      lineItemGid: 'gid://shopify/LineItem/9001',
      title: 'Just chill t-shirt',
      sku: 'SKU-CHILL-01',
      variantTitle: 'White / M',
      image: 'https://picsum.photos/seed/item-1/200',
      productId: '1',
      productGid: 'gid://shopify/Product/1',
      product: {
        id: '1',
        gid: 'gid://shopify/Product/1',
        productType: 'T-Shirt',
        collections: [{ id: 'c1', gid: 'gid://shopify/Collection/c1', title: 'Summer' }],
      },
      variantId: '1',
      variantGid: 'gid://shopify/ProductVariant/1',
      name: 'Just chill t-shirt',
      quantity: 1,
      properties: [{ name: 'Turban', value: 'Blue' }],
    },
  ],
};

async function stubDetail(page: Page, detail: unknown = ORDER_DETAIL) {
  await page.route('**/api/orders/12', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ data: detail, message: 'Success', timestamp: '' }),
    }),
  );
}

/** Opens the first row's detail and returns the dialog, so assertions never
 *  match the list rendered behind it. */
async function openDetail(page: Page) {
  await gotoOrders(page);
  await page
    .getByRole('button', { name: /view details/i })
    .first()
    .click();

  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  return dialog;
}

test.describe('Order detail', () => {
  test('hien ten, email, dien thoai va dia chi giao hang', async ({ page }) => {
    await stubOrderApi(page);
    await stubDetail(page);
    const dialog = await openDetail(page);

    await expect(dialog.getByText('Jane Cooper')).toBeVisible();
    await expect(dialog.getByText('jane@example.com')).toBeVisible();
    await expect(dialog.getByText('+84 912 345 678')).toBeVisible();
    await expect(
      dialog.getByText('12 Nguyen Hue, Floor 4, Ho Chi Minh, HCM, 700000, Vietnam'),
    ).toBeVisible();
  });

  test('bo qua phan dia chi rong, khong de lai dau phay thua', async ({ page }) => {
    await stubOrderApi(page);
    await stubDetail(page, {
      ...ORDER_DETAIL,
      shippingAddress: {
        address1: '12 Nguyen Hue',
        address2: '',
        city: 'Ho Chi Minh',
        province: '',
        zip: '',
        country: 'Vietnam',
      },
    });
    const dialog = await openDetail(page);

    await expect(dialog.getByText('12 Nguyen Hue, Ho Chi Minh, Vietnam')).toBeVisible();
  });

  test('khong co shippingAddress thi khong hien dong dia chi', async ({ page }) => {
    await stubOrderApi(page);
    const { shippingAddress, ...withoutAddress } = ORDER_DETAIL;
    await stubDetail(page, withoutAddress);
    const dialog = await openDetail(page);

    await expect(dialog.getByText('Jane Cooper')).toBeVisible();
    await expect(dialog.getByText(/nguyen hue/i)).toBeHidden();
  });

  test('dung title cua item thay vi name', async ({ page }) => {
    await stubOrderApi(page);
    await stubDetail(page, {
      ...ORDER_DETAIL,
      items: [{ ...ORDER_DETAIL.items[0], title: 'Tieu de rieng', name: 'Ten fallback' }],
    });
    const dialog = await openDetail(page);

    // The campaign label starts with the title too, so target the item heading.
    await expect(dialog.getByRole('heading', { name: 'Tieu de rieng' })).toBeVisible();
  });

  test('thieu title thi quay ve name', async ({ page }) => {
    await stubOrderApi(page);
    const { title, ...itemWithoutTitle } = ORDER_DETAIL.items[0];
    await stubDetail(page, { ...ORDER_DETAIL, items: [itemWithoutTitle] });
    const dialog = await openDetail(page);

    await expect(dialog.getByRole('heading', { name: 'Just chill t-shirt' })).toBeVisible();
  });

  test('hien sku va product type', async ({ page }) => {
    await stubOrderApi(page);
    await stubDetail(page);
    const dialog = await openDetail(page);

    await expect(dialog.getByText('SKU-CHILL-01')).toBeVisible();
    // `exact` because 'T-Shirt' also matches inside 'Just chill t-shirt';
    // `first` because the modal prints the product type under Campaign and Variants.
    await expect(dialog.getByText('T-Shirt', { exact: true }).first()).toBeVisible();
  });

  test('nhan campaign ghep title, variant va collection theo thu tu', async ({ page }) => {
    await stubOrderApi(page);
    await stubDetail(page);
    const dialog = await openDetail(page);

    await expect(
      dialog.getByRole('link', { name: 'Just chill t-shirt / White / M / Summer' }),
    ).toBeVisible();
  });

  test('thieu variant hoac collection thi khong de lai dau gach thua', async ({ page }) => {
    await stubOrderApi(page);
    await stubDetail(page, {
      ...ORDER_DETAIL,
      items: [
        {
          ...ORDER_DETAIL.items[0],
          variantTitle: '',
          product: { ...ORDER_DETAIL.items[0].product, collections: [] },
        },
      ],
    });
    const dialog = await openDetail(page);

    await expect(
      dialog.getByRole('link', { name: 'Just chill t-shirt', exact: true }),
    ).toBeVisible();
  });

  test('hien tuy chon ca nhan hoa cua item', async ({ page }) => {
    await stubOrderApi(page);
    await stubDetail(page);
    const dialog = await openDetail(page);

    await expect(dialog.getByText('Turban', { exact: true })).toBeVisible();
    await expect(dialog.getByText('Blue', { exact: true })).toBeVisible();
  });

  test('nut regenerate trong detail gui orderIds cua don dang xem', async ({ page }) => {
    await stubOrderApi(page);
    await stubDetail(page);
    await page.route('**/api/orders/print-files/regenerate', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: [{ id: 12, printFile: 'https://picsum.photos/seed/order-12-new/400' }],
          message: 'Success',
          timestamp: '',
        }),
      }),
    );

    const dialog = await openDetail(page);

    const pending = page.waitForRequest('**/api/orders/print-files/regenerate');
    await dialog.getByRole('button', { name: /regenerate/i }).click();
    const request = await pending;

    expect(request.method()).toBe('POST');
    expect(JSON.parse(request.postData() ?? '{}')).toEqual({ orderIds: [12] });
    await expect(page.getByText(/print file regenerated/i)).toBeVisible();
  });

  test('regenerate trong detail tai lai chi tiet don', async ({ page }) => {
    await stubOrderApi(page);

    let detailCalls = 0;
    await page.route('**/api/orders/12', (route) => {
      detailCalls += 1;
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ data: ORDER_DETAIL, message: 'Success', timestamp: '' }),
      });
    });
    await page.route('**/api/orders/print-files/regenerate', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: [{ id: 12, printFile: 'https://picsum.photos/seed/order-12-new/400' }],
          message: 'Success',
          timestamp: '',
        }),
      }),
    );

    const dialog = await openDetail(page);
    const before = detailCalls;
    await dialog.getByRole('button', { name: /regenerate/i }).click();

    // The preview must follow the new URL, so the detail cache has to expire.
    await expect.poll(() => detailCalls).toBeGreaterThan(before);
  });

  test('regenerate loi thi bao toast, modal van mo', async ({ page }) => {
    await stubOrderApi(page);
    await stubDetail(page);
    await page.route('**/api/orders/print-files/regenerate', (route) =>
      route.fulfill({ status: 500, contentType: 'application/json', body: '{}' }),
    );

    const dialog = await openDetail(page);
    await dialog.getByRole('button', { name: /regenerate/i }).click();

    await expect(page.getByText(/regenerate failed/i)).toBeVisible();
    await expect(dialog).toBeVisible();
  });

  test('API loi thi bao trong modal', async ({ page }) => {
    await stubOrderApi(page);
    await page.route('**/api/orders/12', (route) =>
      route.fulfill({ status: 500, contentType: 'application/json', body: '{}' }),
    );
    const dialog = await openDetail(page);

    await expect(dialog.getByText(/could not load this order/i)).toBeVisible();
  });
});
