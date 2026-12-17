'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import toast from '@/components/system/Toast/Toast';
import { removeItemsFromLists } from '@/hooks/assets/patchItemInLists';
import { VECTOR_QUERY_KEY } from '@/hooks/vector/invalidateVectorSurfaces';
import { deleteVector } from '@/lib/services/vector.service';
import { apiErrorMessage } from '@/utils/apiError.util';

interface UseDeleteVectorsOptions {
  libraryId: number | string;
  collectionId: number | string;
  onDeleted?: () => void;
}

/** Takes a list, so one card and a multi-selection share the same mutation. */
export function useDeleteVectors({ libraryId, collectionId, onDeleted }: UseDeleteVectorsOptions) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: ['delete-vectors', String(libraryId), String(collectionId), 'no-message'],
    mutationFn: (ids: Array<number | string>) =>
      Promise.all(ids.map((id) => deleteVector(libraryId, collectionId, id))),
    onSuccess: (_data, ids) => {
      removeItemsFromLists(queryClient, VECTOR_QUERY_KEY, ids);
      toast.success(ids.length > 1 ? `${ids.length} vectors deleted` : 'Vector deleted');
      onDeleted?.();
    },
    onError: (error) => {
      // A batch can fail part way, so what is still on the server decides what the list shows.
      queryClient.invalidateQueries({ queryKey: [VECTOR_QUERY_KEY] });
      toast.danger(apiErrorMessage(error, 'Delete failed. Please try again.'));
    },
  });
}
