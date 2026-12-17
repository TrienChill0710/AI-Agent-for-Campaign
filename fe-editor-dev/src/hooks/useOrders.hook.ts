import { useQuery } from '@tanstack/react-query';
import { type FetchOrdersParams, fetchOrders } from '@/lib/services/order.service';
import type { Order, OrderApiPagination } from '@/types/order.types';
import { mapOrderRecords } from '@/utils/order.util';

export interface UseOrdersResult {
  orders: Order[];
  pagination: OrderApiPagination;
  isLoading: boolean;
  isError: boolean;
  error: unknown;
  refetch: () => void;
}

export const ORDERS_QUERY_KEY = 'orders';

export const ordersQueryKey = (params: FetchOrdersParams) => [ORDERS_QUERY_KEY, params];

export default function useOrders(params: FetchOrdersParams): UseOrdersResult {
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ordersQueryKey(params),
    queryFn: () => fetchOrders(params),
    // Sang trang moi van giu ket qua cu tren man hinh cho do giat
    placeholderData: (previous) => previous,
  });

  return {
    orders: mapOrderRecords(data?.data.data ?? []),
    pagination: data?.data.pagination ?? {
      limit: params.limit,
      currentPage: params.page,
      totalRecords: 0,
      totalPages: 0,
    },
    isLoading,
    isError,
    error,
    refetch,
  };
}
