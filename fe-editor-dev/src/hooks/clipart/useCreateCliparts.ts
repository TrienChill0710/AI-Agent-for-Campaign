'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import toast from '@/components/system/Toast/Toast';
import { refreshItemList } from '@/hooks/assets/patchItemInLists';
import { CLIPART_QUERY_KEY } from '@/hooks/clipart/invalidateClipartSurfaces';
import { refreshListOnly } from '@/hooks/collection/invalidateCollectionSurfaces';
import { createCliparts } from '@/lib/services/clipart.service';
import type { CreateClipartItem } from '@/types/library.types';
import { apiErrorMessage } from '@/utils/apiError.util';

interface UseCreateClipartsOptions {
  libraryId?: number | string;
  collectionId?: number | string;
  onCreated?: () => void;
  failureMessage?: string;
  /** False when the caller creates several batches and refreshes once at the end. */
  refreshOnCreate?: boolean;
}

interface CreateClipartsVariables {
  cliparts: CreateClipartItem[];
  libraryId?: number | string;
  collectionId?: number | string;
}

export function useCreateCliparts({
  libraryId,
  collectionId,
  onCreated,
  failureMessage = 'Upload failed. Please try again.',
  refreshOnCreate = true,
}: UseCreateClipartsOptions = {}) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: [
      'create-cliparts',
      String(libraryId ?? ''),
      String(collectionId ?? ''),
      'no-message',
    ],
    mutationFn: (variables: CreateClipartsVariables) => {
      const library = variables.libraryId ?? libraryId;
      const collection = variables.collectionId ?? collectionId;
      if (library === undefined || collection === undefined) {
        throw new Error('useCreateCliparts needs a library and a collection.');
      }
      return createCliparts(library, collection, variables.cliparts);
    },
    onSuccess: (_created, variables) => {
      if (refreshOnCreate) {
        refreshItemList(
          queryClient,
          CLIPART_QUERY_KEY,
          variables.collectionId ?? collectionId ?? '',
        );
        refreshListOnly(queryClient);
      }
      onCreated?.();
    },
    onError: (error) => {
      toast.danger(apiErrorMessage(error, failureMessage));
    },
  });
}
