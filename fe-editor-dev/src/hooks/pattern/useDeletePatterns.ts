'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import toast from '@/components/system/Toast/Toast';
import { removeItemsFromLists } from '@/hooks/assets/patchItemInLists';
import { PATTERN_QUERY_KEY } from '@/hooks/pattern/invalidatePatternSurfaces';
import { deletePattern } from '@/lib/services/pattern.service';
import { apiErrorMessage } from '@/utils/apiError.util';

interface UseDeletePatternsOptions {
  libraryId: number | string;
  collectionId: number | string;
  onDeleted?: () => void;
}

export function useDeletePatterns({
  libraryId,
  collectionId,
  onDeleted,
}: UseDeletePatternsOptions) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: ['delete-patterns', String(libraryId), String(collectionId), 'no-message'],
    mutationFn: (ids: Array<number | string>) =>
      Promise.all(ids.map((id) => deletePattern(libraryId, collectionId, id))),
    onSuccess: (_data, ids) => {
      removeItemsFromLists(queryClient, PATTERN_QUERY_KEY, ids);
      toast.success(ids.length > 1 ? `${ids.length} patterns deleted` : 'Pattern deleted');
      onDeleted?.();
    },
    onError: (error) => {
      // A batch can fail part way, so what is still on the server decides what the list shows.
      queryClient.invalidateQueries({ queryKey: [PATTERN_QUERY_KEY] });
      toast.danger(apiErrorMessage(error, 'Delete failed. Please try again.'));
    },
  });
}
