'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import toast from '@/components/system/Toast/Toast';
import { patchItemInLists } from '@/hooks/assets/patchItemInLists';
import { COLOR_QUERY_KEY } from '@/hooks/color/invalidateColorSurfaces';
import { updateColor } from '@/lib/services/color.service';
import type { UpdateColorBody } from '@/types/element.types';
import { apiErrorMessage } from '@/utils/apiError.util';

interface UseUpdateColorOptions {
  libraryId: number | string;
  onUpdated?: () => void;
}

interface UpdateColorVariables extends UpdateColorBody {
  collectionId: number | string;
  id: number | string;
}

export function useUpdateColor({ libraryId, onUpdated }: UseUpdateColorOptions) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: ['update-color', String(libraryId), 'no-message'],
    mutationFn: ({ collectionId, id, ...body }: UpdateColorVariables) =>
      updateColor(libraryId, collectionId, id, body),
    onSuccess: (updated) => {
      patchItemInLists(queryClient, COLOR_QUERY_KEY, updated);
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
