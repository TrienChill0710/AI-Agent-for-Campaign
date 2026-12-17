import { useQuery } from '@tanstack/react-query';
import { fetchOrderDetail } from '@/lib/services/order.service';
import type { Order } from '@/types/order.types';
import { mapOrderRecord } from '@/utils/order.util';

export interface UseOrderDetailResult {
  order: Order | null;
  isLoading: boolean;
  isError: boolean;
  error: unknown;
  refetch: () => void;
}

export const ORDER_DETAIL_QUERY_KEY = 'order-detail';

export const orderDetailQueryKey = (id: number | null) => [ORDER_DETAIL_QUERY_KEY, id];

export default function useOrderDetail(id: number | null): UseOrderDetailResult {
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: orderDetailQueryKey(id),
    queryFn: () => fetchOrderDetail(id as number),
    enabled: id !== null,
  });

  return {
    order: data ? mapOrderRecord(data) : null,
    isLoading: id !== null && isLoading,
    isError,
    error,
    refetch,
  };
}
