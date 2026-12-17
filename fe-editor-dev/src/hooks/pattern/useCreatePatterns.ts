'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import toast from '@/components/system/Toast/Toast';
import { refreshItemList } from '@/hooks/assets/patchItemInLists';
import { refreshListOnly } from '@/hooks/collection/invalidateCollectionSurfaces';
import { PATTERN_QUERY_KEY } from '@/hooks/pattern/invalidatePatternSurfaces';
import { createPatterns } from '@/lib/services/pattern.service';
import type { CreatePatternItem } from '@/types/element.types';
import { apiErrorMessage } from '@/utils/apiError.util';

interface UseCreatePatternsOptions {
  libraryId: number | string;
  collectionId: number | string;
  onCreated?: () => void;
  failureMessage?: string;
  /** False when the caller moves the new items and refreshes once afterwards. */
  refreshOnCreate?: boolean;
}

export function useCreatePatterns({
  libraryId,
  collectionId,
  onCreated,
  failureMessage = 'Upload failed. Please try again.',
  refreshOnCreate = true,
}: UseCreatePatternsOptions) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: ['create-patterns', String(libraryId), String(collectionId), 'no-message'],
    mutationFn: (patterns: CreatePatternItem[]) =>
      createPatterns(libraryId, collectionId, patterns),
    onSuccess: () => {
      if (refreshOnCreate) {
        refreshItemList(queryClient, PATTERN_QUERY_KEY, collectionId);
        refreshListOnly(queryClient);
      }
      onCreated?.();
    },
    onError: (error) => {
      toast.danger(apiErrorMessage(error, failureMessage));
    },
  });
}
