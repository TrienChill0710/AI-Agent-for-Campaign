'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import toast from '@/components/system/Toast/Toast';
import { removeItemsFromLists } from '@/hooks/assets/patchItemInLists';
import { FONT_QUERY_KEY } from '@/hooks/font/invalidateFontSurfaces';
import { deleteFont } from '@/lib/services/font.service';
import { apiErrorMessage } from '@/utils/apiError.util';

interface UseDeleteFontsOptions {
  libraryId: number | string;
  collectionId: number | string;
  onDeleted?: () => void;
}

/** Takes a list, so one card and a multi-selection share the same mutation. */
export function useDeleteFonts({ libraryId, collectionId, onDeleted }: UseDeleteFontsOptions) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: ['delete-fonts', String(libraryId), String(collectionId), 'no-message'],
    mutationFn: (ids: Array<number | string>) =>
      Promise.all(ids.map((id) => deleteFont(libraryId, collectionId, id))),
    onSuccess: (_data, ids) => {
      removeItemsFromLists(queryClient, FONT_QUERY_KEY, ids);
      toast.success(ids.length > 1 ? `${ids.length} fonts deleted` : 'Font deleted');
      onDeleted?.();
    },
    onError: (error) => {
      // A batch can fail part way, so what is still on the server decides what the list shows.
      queryClient.invalidateQueries({ queryKey: [FONT_QUERY_KEY] });
      toast.danger(apiErrorMessage(error, 'Delete failed. Please try again.'));
    },
  });
}
