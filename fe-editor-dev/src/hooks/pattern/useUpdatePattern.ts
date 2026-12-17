'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import toast from '@/components/system/Toast/Toast';
import { patchItemInLists } from '@/hooks/assets/patchItemInLists';
import { PATTERN_QUERY_KEY } from '@/hooks/pattern/invalidatePatternSurfaces';
import { updatePattern } from '@/lib/services/pattern.service';
import type { UpdatePatternBody } from '@/types/element.types';
import { apiErrorMessage } from '@/utils/apiError.util';

interface UseUpdatePatternOptions {
  libraryId: number | string;
  onUpdated?: () => void;
}

interface UpdatePatternVariables extends UpdatePatternBody {
  collectionId: number | string;
  id: number | string;
}

export function useUpdatePattern({ libraryId, onUpdated }: UseUpdatePatternOptions) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: ['update-pattern', String(libraryId), 'no-message'],
    mutationFn: ({ collectionId, id, ...body }: UpdatePatternVariables) =>
      updatePattern(libraryId, collectionId, id, body),
    onSuccess: (updated) => {
      patchItemInLists(queryClient, PATTERN_QUERY_KEY, updated);
      onUpdated?.();
    },
    onError: (error, { name, thumbnailMediaId }) => {
      const fallback =
        name !== undefined
          ? 'Rename failed. Please try again.'
          : thumbnailMediaId !== undefined
            ? 'Failed to update thumbnail. Please try again.'
            : 'Update failed. Please try again.';
      toast.danger(apiErrorMessage(error, fallback));
    },
  });
}
