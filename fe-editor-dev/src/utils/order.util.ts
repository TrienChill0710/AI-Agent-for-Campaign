import { type DateValue, toCalendarDate } from '@internationalized/date';
import dayjs from 'dayjs';
import type {
  Order,
  OrderApiItem,
  OrderApiRecord,
  OrderApiShippingAddress,
} from '@/types/order.types';

export const ORDER_DATE_FORMAT = 'MMM D, YYYY, h:mm A';

export const formatOrderDate = (isoDate: string): string => {
  const date = dayjs(isoDate);
  return date.isValid() ? date.format(ORDER_DATE_FORMAT) : '';
};

export const toDateParam = (date: DateValue | null): string | undefined =>
  date ? toCalendarDate(date).toString() : undefined;

export const mapOrderRecord = (record: OrderApiRecord): Order => ({
  id: String(record.id),
  orderName: record.orderName,
  printFileUrls: record.printFile ? [record.printFile] : [],
  itemName: record.items[0]?.name ?? '',
  quantity: record.items.reduce((total, item) => total + item.quantity, 0),
  customer: {
    // `displayName` is what the list shows; `name` only comes back on the
    // detail endpoint, so fall through rather than picking one.
    name: record.customer?.displayName || record.customer?.name || '',
    email: record.customer?.email || record.email || '',
    phone: record.customer?.phone ?? '',
  },
  shippingAddress: record.shippingAddress,
  date: formatOrderDate(record.orderCreatedAt),
  createdAt: record.orderCreatedAt,
  shopifyOrderId: record.shopifyOrderId,
  isMakeitOrder: record.isMakeitOrder,
  items: record.items,
});

export const mapOrderRecords = (records: OrderApiRecord[]): Order[] => records.map(mapOrderRecord);

/** One-line postal address; blank parts are dropped so no stray commas remain. */
export const formatShippingAddress = (address?: OrderApiShippingAddress): string =>
  address
    ? [
        address.address1,
        address.address2,
        address.city,
        address.province,
        address.zip,
        address.country,
      ]
        .map((part) => part?.trim())
        .filter(Boolean)
        .join(', ')
    : '';

/**
 * Placeholder campaign label until the API returns a campaign of its own:
 * item title, variant title and collection title, in that order, with blanks
 * dropped so the separator never doubles up.
 */
export const campaignLabel = (item: OrderApiItem): string =>
  [item.title || item.name, item.variantTitle, item.product?.collections?.[0]?.title]
    .map((part) => part?.trim())
    .filter(Boolean)
    .join(' / ');

export const printFileName = (order: Order, url: string): string => {
  const base = url.split('/').pop()?.split('?')[0] || 'print-file';
  const prefix = order.orderName.replace(/[^\w.-]+/g, '');

  return prefix ? `${prefix}-${base}` : base;
};
