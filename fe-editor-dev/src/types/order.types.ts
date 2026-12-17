export interface OrderApiCustomer {
  name: string;
  displayName: string;
  email: string;
  phone: string;
}

export interface OrderApiShippingAddress {
  address1: string;
  address2: string;
  city: string;
  province: string;
  zip: string;
  country: string;
}

export interface OrderApiCollection {
  id: string;
  gid: string;
  title: string;
}

export interface OrderApiProduct {
  id: string;
  gid: string;
  productType: string;
  collections: OrderApiCollection[];
}

export interface OrderApiItemProperty {
  name: string;
  value: string;
}

export interface OrderApiItem {
  id: number;
  shopifyLineItemId: string;
  lineItemGid: string;
  title?: string;
  sku?: string;
  variantTitle?: string;
  image?: string;
  productId: string;
  productGid: string;
  product?: OrderApiProduct;
  variantId: string;
  variantGid: string;
  name: string;
  quantity: number;
  properties: OrderApiItemProperty[];
}

export interface OrderApiRecord {
  id: number;
  shopifyOrderId: string;
  orderGid: string;
  orderName: string;
  isMakeitOrder: boolean;
  printFile: string | null;
  /** Only the detail endpoint returns these; the list response omits them. */
  email?: string;
  customer: OrderApiCustomer;
  shippingAddress?: OrderApiShippingAddress;
  orderCreatedAt: string;
  items: OrderApiItem[];
}

export interface OrderApiPagination {
  limit: number;
  currentPage: number;
  totalRecords: number;
  totalPages: number;
}

export interface OrderListResponse {
  data: {
    data: OrderApiRecord[];
    pagination: OrderApiPagination;
    timestamp: string;
  };
  message: string;
  timestamp: string;
}

/** One print file the backend rebuilt, keyed by the order it belongs to. */
export interface RegeneratedPrintFile {
  id: number;
  printFile: string;
}

export interface RegeneratePrintFilesResponse {
  data: RegeneratedPrintFile[];
  message: string;
  timestamp: string;
}

export interface OrderDetailResponse {
  data: OrderApiRecord;
  message: string;
  timestamp: string;
}

export interface Order {
  id: string;
  orderName: string;
  printFileUrls: string[];
  itemName: string;
  quantity: number;
  customer: {
    name: string;
    email: string;
    phone: string;
  };
  shippingAddress?: OrderApiShippingAddress;
  date: string;
  createdAt: string;
  storeId?: string;
  shopifyOrderId: string;
  isMakeitOrder: boolean;
  items: OrderApiItem[];
}

export interface Store {
  id: string;
  name: string;
}

export type ViewMode = 'list' | 'grid';

import type { DateValue } from 'react-aria-components';

export interface OrderFilters {
  search: string;
  storeId: string | null;
  date: DateValue | null;
}
