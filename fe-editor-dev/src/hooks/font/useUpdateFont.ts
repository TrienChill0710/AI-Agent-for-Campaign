'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import toast from '@/components/system/Toast/Toast';
import { patchItemInLists } from '@/hooks/assets/patchItemInLists';
import { FONT_QUERY_KEY } from '@/hooks/font/invalidateFontSurfaces';
import { updateFont } from '@/lib/services/font.service';
import type { UpdateFontBody } from '@/types/element.types';
import { apiErrorMessage } from '@/utils/apiError.util';

interface UseUpdateFontOptions {
  libraryId: number | string;
  onUpdated?: () => void;
}

interface UpdateFontVariables extends UpdateFontBody {
  collectionId: number | string;
  id: number | string;
}

export function useUpdateFont({ libraryId, onUpdated }: UseUpdateFontOptions) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: ['update-font', String(libraryId), 'no-message'],
    mutationFn: ({ collectionId, id, ...body }: UpdateFontVariables) =>
      updateFont(libraryId, collectionId, id, body),
    onSuccess: (updated) => {
      patchItemInLists(queryClient, FONT_QUERY_KEY, updated);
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
