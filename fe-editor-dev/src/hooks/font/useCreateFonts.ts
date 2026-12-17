'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import toast from '@/components/system/Toast/Toast';
import { refreshItemList } from '@/hooks/assets/patchItemInLists';
import { refreshListOnly } from '@/hooks/collection/invalidateCollectionSurfaces';
import { FONT_QUERY_KEY } from '@/hooks/font/invalidateFontSurfaces';
import { createFonts } from '@/lib/services/font.service';
import type { CreateFontItem } from '@/types/element.types';
import { apiErrorMessage } from '@/utils/apiError.util';

interface UseCreateFontsOptions {
  libraryId: number | string;
  collectionId: number | string;
  onCreated?: () => void;
  failureMessage?: string;
  /** False when the caller moves the new items and refreshes once afterwards. */
  refreshOnCreate?: boolean;
}

export function useCreateFonts({
  libraryId,
  collectionId,
  onCreated,
  failureMessage = 'Upload failed. Please try again.',
  refreshOnCreate = true,
}: UseCreateFontsOptions) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: ['create-fonts', String(libraryId), String(collectionId), 'no-message'],
    mutationFn: (fonts: CreateFontItem[]) => createFonts(libraryId, collectionId, fonts),
    onSuccess: () => {
      if (refreshOnCreate) {
        refreshItemList(queryClient, FONT_QUERY_KEY, collectionId);
        refreshListOnly(queryClient);
      }
      onCreated?.();
    },
    onError: (error) => {
      toast.danger(apiErrorMessage(error, failureMessage));
    },
  });
}
