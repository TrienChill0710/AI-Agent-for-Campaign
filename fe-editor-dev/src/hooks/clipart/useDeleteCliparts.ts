'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import toast from '@/components/system/Toast/Toast';
import { removeItemsFromLists } from '@/hooks/assets/patchItemInLists';
import { CLIPART_QUERY_KEY } from '@/hooks/clipart/invalidateClipartSurfaces';
import { deleteClipart } from '@/lib/services/clipart.service';
import { apiErrorMessage } from '@/utils/apiError.util';

interface UseDeleteClipartsOptions {
  libraryId: number | string;
  collectionId: number | string;
  onDeleted?: () => void;
}

/** Takes a list, so one card and a multi-selection share the same mutation. */
export function useDeleteCliparts({
  libraryId,
  collectionId,
  onDeleted,
}: UseDeleteClipartsOptions) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: ['delete-cliparts', String(libraryId), String(collectionId), 'no-message'],
    mutationFn: (ids: Array<number | string>) =>
      Promise.all(ids.map((id) => deleteClipart(libraryId, collectionId, id))),
    onSuccess: (_data, ids) => {
      toast.success(ids.length > 1 ? `${ids.length} cliparts deleted` : 'Clipart deleted');
      removeItemsFromLists(queryClient, CLIPART_QUERY_KEY, ids);
      onDeleted?.();
    },
    onError: (error) => {
      // A batch can fail part way, so what is still on the server decides what the list shows.
      queryClient.invalidateQueries({ queryKey: [CLIPART_QUERY_KEY] });
      toast.danger(apiErrorMessage(error, 'Delete failed. Please try again.'));
    },
  });
}
