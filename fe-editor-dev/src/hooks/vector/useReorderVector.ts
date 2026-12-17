'use client';

import { useMutation } from '@tanstack/react-query';
import toast from '@/components/system/Toast/Toast';
import { reorderVector } from '@/lib/services/vector.service';
import type { ReorderVectorBody, VectorRecord } from '@/types/element.types';
import { apiErrorMessage } from '@/utils/apiError.util';

interface UseReorderVectorOptions {
  libraryId: number | string;
  collectionId: number | string;
  onReordered?: () => void;
}

/** Builds the neighbour payload from the list the grid already renders. */
export function reorderVectorPayload(
  vectors: VectorRecord[],
  fromIndex: number,
  toIndex: number,
): ReorderVectorBody {
  const moved = vectors[fromIndex];
  const rest = vectors.filter((_, index) => index !== fromIndex);
  const prev = rest[toIndex - 1];
  const next = rest[toIndex];

  return {
    vectorId: moved.id,
    ...(prev ? { prevId: prev.id, prevOrder: prev.numericalOrder } : {}),
    ...(next ? { nextId: next.id, nextOrder: next.numericalOrder } : {}),
  };
}

export function useReorderVector({
  libraryId,
  collectionId,
  onReordered,
}: UseReorderVectorOptions) {
  return useMutation({
    mutationKey: ['reorder-vector', String(libraryId), String(collectionId), 'no-message'],
    mutationFn: (body: ReorderVectorBody) => reorderVector(libraryId, collectionId, body),
    onSuccess: () => onReordered?.(),
    onError: (error) => {
      toast.danger(apiErrorMessage(error, 'Could not reorder. Please try again.'));
    },
  });
}
