'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import toast from '@/components/system/Toast/Toast';
import { patchItemInLists } from '@/hooks/assets/patchItemInLists';
import { VECTOR_QUERY_KEY } from '@/hooks/vector/invalidateVectorSurfaces';
import { updateVector } from '@/lib/services/vector.service';
import type { UpdateVectorBody } from '@/types/element.types';
import { apiErrorMessage } from '@/utils/apiError.util';

interface UseUpdateVectorOptions {
  libraryId: number | string;
  onUpdated?: () => void;
}

interface UpdateVectorVariables extends UpdateVectorBody {
  collectionId: number | string;
  id: number | string;
}

export function useUpdateVector({ libraryId, onUpdated }: UseUpdateVectorOptions) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: ['update-vector', String(libraryId), 'no-message'],
    mutationFn: ({ collectionId, id, ...body }: UpdateVectorVariables) =>
      updateVector(libraryId, collectionId, id, body),
    onSuccess: (updated) => {
      patchItemInLists(queryClient, VECTOR_QUERY_KEY, updated);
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
