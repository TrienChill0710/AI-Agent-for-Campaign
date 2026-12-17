'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import toast from '@/components/system/Toast/Toast';
import { removeItemsFromLists } from '@/hooks/assets/patchItemInLists';
import { COLOR_QUERY_KEY } from '@/hooks/color/invalidateColorSurfaces';
import { deleteColor } from '@/lib/services/color.service';
import { apiErrorMessage } from '@/utils/apiError.util';

interface UseDeleteColorsOptions {
  libraryId: number | string;
  collectionId: number | string;
  onDeleted?: () => void;
}

export function useDeleteColors({ libraryId, collectionId, onDeleted }: UseDeleteColorsOptions) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: ['delete-colors', String(libraryId), String(collectionId), 'no-message'],
    mutationFn: (ids: Array<number | string>) =>
      Promise.all(ids.map((id) => deleteColor(libraryId, collectionId, id))),
    onSuccess: (_data, ids) => {
      removeItemsFromLists(queryClient, COLOR_QUERY_KEY, ids);
      toast.success(ids.length > 1 ? `${ids.length} colors deleted` : 'Color deleted');
      onDeleted?.();
    },
    onError: (error) => {
      // A batch can fail part way, so what is still on the server decides what the list shows.
      queryClient.invalidateQueries({ queryKey: [COLOR_QUERY_KEY] });
      toast.danger(apiErrorMessage(error, 'Delete failed. Please try again.'));
    },
  });
}
