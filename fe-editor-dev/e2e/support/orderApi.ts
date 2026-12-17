import { expect, type Page } from '@playwright/test';

/**
 * Stubs shaped exactly like `OrderApiRecord`, so the view maps them through
 * `mapOrderRecord` the same way it maps a real response. An approximate shape
 * would still render the order name and hide mapping bugs.
 */
export const ORDER_ROWS = [
  {
    id: 12,
    shopifyOrderId: '5001',
    orderGid: 'gid://shopify/Order/5001',
    orderName: '#SPF.1000',
    isMakeitOrder: true,
    // Host phai nam trong NEXT_PUBLIC_IMAGE_DOMAINS, khong thi next/image nem loi
    // runtime va ca trang trang.
    printFile: 'https://picsum.photos/seed/order-12/400',
    customer: { displayName: 'Jane Cooper', email: 'jane@example.com' },
    orderCreatedAt: '2026-08-01T10:00:00Z',
    items: [
      {
        id: 1,
        shopifyLineItemId: '9001',
        lineItemGid: 'gid://shopify/LineItem/9001',
        productId: '1',
        productGid: 'gid://shopify/Product/1',
        variantId: '1',
        variantGid: 'gid://shopify/ProductVariant/1',
        name: 'Just chill t-shirt',
        quantity: 1,
        properties: [],
      },
    ],
  },
  {
    id: 13,
    shopifyOrderId: '5002',
    orderGid: 'gid://shopify/Order/5002',
    orderName: '#SPF.1001',
    isMakeitOrder: true,
    printFile: null,
    customer: { displayName: 'Cody Fisher', email: 'cody@example.com' },
    orderCreatedAt: '2026-08-02T10:00:00Z',
    items: [
      {
        id: 2,
        shopifyLineItemId: '9002',
        lineItemGid: 'gid://shopify/LineItem/9002',
        productId: '1',
        productGid: 'gid://shopify/Product/1',
        variantId: '1',
        variantGid: 'gid://shopify/ProductVariant/1',
        name: 'Just chill t-shirt',
        quantity: 2,
        properties: [],
      },
    ],
  },
];

export interface OrderApiStub {
  /** Query strings of every `/api/orders/list` request, oldest first. */
  listQueries: () => URLSearchParams[];
  lastListQuery: () => URLSearchParams | undefined;
  listCalls: () => number;
}

export async function stubOrderApi(page: Page, totalRecords = ORDER_ROWS.length) {
  await page.route('**/api/auth/me', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ data: { shopId: 1, shopDomain: 'demo.myshopify.com' } }),
    }),
  );

  const queries: URLSearchParams[] = [];

  await page.route('**/api/orders/list**', (route) => {
    queries.push(new URL(route.request().url()).searchParams);
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        data: {
          data: ORDER_ROWS,
          pagination: {
            limit: 10,
            currentPage: 1,
            totalRecords,
            totalPages: Math.ceil(totalRecords / 10),
          },
          timestamp: '',
        },
        message: 'Success',
        timestamp: '',
      }),
    });
  });

  return {
    listQueries: () => queries,
    lastListQuery: () => queries.at(-1),
    listCalls: () => queries.length,
  } satisfies OrderApiStub;
}

export async function gotoOrders(page: Page) {
  await page.goto('/order');
  await expect(page.getByText('#SPF.1000')).toBeVisible();
}

/** Ticks the header checkbox, which selects every row on the current page. */
export async function selectWholePage(page: Page) {
  await page.locator('input[type="checkbox"]').first().check({ force: true });
  await expect(page.getByRole('button', { name: /regenerate/i })).toBeVisible();
}

/** Ticks the checkbox of the row at `index` (0 = first order row). */
export async function selectRow(page: Page, index = 0) {
  await page
    .locator('input[type="checkbox"]')
    .nth(index + 1)
    .check({ force: true });
  await expect(page.getByRole('button', { name: /regenerate/i })).toBeVisible();
}
