import { API_PATHS } from '@/constants/api.constant';
import { client } from '@/lib/api/client.gen';
import type {
  OrderApiRecord,
  OrderDetailResponse,
  OrderListResponse,
  RegeneratedPrintFile,
  RegeneratePrintFilesResponse,
} from '@/types/order.types';

export type OrderSortDirection = 'ASC' | 'DESC';
export type OrderSortField = 'orderName' | 'orderCreatedAt';

export interface FetchOrdersParams {
  page: number;
  limit: number;
  search?: string;
  orderBy?: OrderSortField;
  orderDirection?: OrderSortDirection;
  orderCreatedAt?: string;
}

export const fetchOrders = async ({
  page,
  limit,
  search,
  orderBy,
  orderDirection,
  orderCreatedAt,
}: FetchOrdersParams): Promise<OrderListResponse> => {
  const { data, error } = await client.get<OrderListResponse>({
    url: API_PATHS.orders,
    query: {
      page,
      limit,
      ...(search ? { search } : {}),
      ...(orderBy ? { orderBy } : {}),
      ...(orderDirection ? { orderDirection } : {}),
      ...(orderCreatedAt ? { orderCreatedAt } : {}),
    },
  });

  if (error) {
    throw error;
  }

  return data as OrderListResponse;
};

export const fetchOrderDetail = async (id: number): Promise<OrderApiRecord> => {
  const { data, error } = await client.get<OrderDetailResponse>({
    url: API_PATHS.orderDetail,
    path: { id },
  });

  if (error) {
    throw error;
  }

  return (data as OrderDetailResponse).data;
};

export interface ExportOrdersParams {
  search?: string;
  orderCreatedAt?: string;
}

export interface OrderExportFile {
  blob: Blob;
  filename: string;
}

const resolveExportFilename = (response: Response): string => {
  const disposition = response.headers.get('Content-Disposition') ?? '';

  const encoded = /filename\*=UTF-8''([^;]+)/i.exec(disposition)?.[1];
  if (encoded) {
    try {
      return decodeURIComponent(encoded);
    } catch {}
  }

  const plain = /filename="?([^";]+)"?/i.exec(disposition)?.[1];
  if (plain) return plain.trim();

  const isZip = (response.headers.get('Content-Type') ?? '').includes('zip');
  const today = new Date().toISOString().slice(0, 10);
  return `orders-${today}.${isZip ? 'zip' : 'csv'}`;
};

export const exportOrders = async ({
  search,
  orderCreatedAt,
}: ExportOrdersParams): Promise<OrderExportFile> => {
  const { data, error, response } = await client.get<Blob>({
    url: API_PATHS.ordersExport,
    query: {
      ...(search ? { search } : {}),
      ...(orderCreatedAt ? { orderCreatedAt } : {}),
    },
    headers: { Accept: 'text/csv, application/zip' },
    parseAs: 'blob',
  });

  if (error) {
    throw error;
  }

  return { blob: data as Blob, filename: resolveExportFilename(response) };
};

/**
 * Two shapes, per the backend contract: the whole result set is requested with
 * the flag alone, a subset with the ids alone — neither body carries both.
 */
export type RegeneratePrintFilesParams = { isSelectedAll: true } | { orderIds: number[] };

/** Rebuild print files and return the fresh URLs. */
export const regeneratePrintFiles = async (
  params: RegeneratePrintFilesParams,
): Promise<RegeneratedPrintFile[]> => {
  const { data, error } = await client.post<RegeneratePrintFilesResponse>({
    url: API_PATHS.ordersRegeneratePrintFiles,
    body: params,
  });

  if (error) {
    throw error;
  }

  return (data as RegeneratePrintFilesResponse).data ?? [];
};
