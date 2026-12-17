'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import toast from '@/components/system/Toast/Toast';
import { refreshItemList } from '@/hooks/assets/patchItemInLists';
import { refreshListOnly } from '@/hooks/collection/invalidateCollectionSurfaces';
import { VECTOR_QUERY_KEY } from '@/hooks/vector/invalidateVectorSurfaces';
import { createVectors } from '@/lib/services/vector.service';
import type { CreateVectorItem } from '@/types/element.types';
import { apiErrorMessage } from '@/utils/apiError.util';

interface UseCreateVectorsOptions {
  libraryId: number | string;
  collectionId: number | string;
  onCreated?: () => void;
  failureMessage?: string;
  /** False when the caller moves the new items and refreshes once afterwards. */
  refreshOnCreate?: boolean;
}

export function useCreateVectors({
  libraryId,
  collectionId,
  onCreated,
  failureMessage = 'Upload failed. Please try again.',
  refreshOnCreate = true,
}: UseCreateVectorsOptions) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: ['create-vectors', String(libraryId), String(collectionId), 'no-message'],
    mutationFn: (vectors: CreateVectorItem[]) => createVectors(libraryId, collectionId, vectors),
    onSuccess: () => {
      if (refreshOnCreate) {
        refreshItemList(queryClient, VECTOR_QUERY_KEY, collectionId);
        refreshListOnly(queryClient);
      }
      onCreated?.();
    },
    onError: (error) => {
      toast.danger(apiErrorMessage(error, failureMessage));
    },
  });
}
