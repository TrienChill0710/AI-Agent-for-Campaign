import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ORDER_DETAIL_QUERY_KEY } from '@/hooks/useOrderDetail.hook';
import { ORDERS_QUERY_KEY } from '@/hooks/useOrders.hook';
import {
  type RegeneratePrintFilesParams,
  regeneratePrintFiles,
} from '@/lib/services/order.service';
import type { RegeneratedPrintFile } from '@/types/order.types';

export default function useRegeneratePrintFiles() {
  const queryClient = useQueryClient();

  return useMutation<RegeneratedPrintFile[], unknown, RegeneratePrintFilesParams>({
    mutationFn: regeneratePrintFiles,
    // The rows carry the print file URLs, so every cached page is stale once
    // the backend has rebuilt them.
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [ORDERS_QUERY_KEY] });
      // The detail modal shows the print file too, so its cache is stale as well.
      queryClient.invalidateQueries({ queryKey: [ORDER_DETAIL_QUERY_KEY] });
    },
  });
}
