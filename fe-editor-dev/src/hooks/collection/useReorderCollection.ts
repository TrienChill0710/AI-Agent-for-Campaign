'use client';

import { useMutation } from '@tanstack/react-query';
import toast from '@/components/system/Toast/Toast';
import { reorderCollection } from '@/lib/services/collection.service';
import type { CollectionRecord, ReorderCollectionBody } from '@/types/library.types';
import { apiErrorMessage } from '@/utils/apiError.util';

interface UseReorderCollectionOptions {
  libraryId: number | string;
  onReordered?: () => void;
}

/** Builds the neighbour payload from the list the grid already renders. */
export function reorderPayload(
  collections: CollectionRecord[],
  fromIndex: number,
  toIndex: number,
): ReorderCollectionBody {
  const moved = collections[fromIndex];
  const rest = collections.filter((_, index) => index !== fromIndex);
  const prev = rest[toIndex - 1];
  const next = rest[toIndex];

  return {
    collectionId: moved.id,
    ...(prev ? { prevId: prev.id, prevOrder: prev.numericalOrder } : {}),
    ...(next ? { nextId: next.id, nextOrder: next.numericalOrder } : {}),
  };
}

export function useReorderCollection({ libraryId, onReordered }: UseReorderCollectionOptions) {
  return useMutation({
    mutationKey: ['reorder-collection', String(libraryId), 'no-message'],
    mutationFn: (body: ReorderCollectionBody) => reorderCollection(libraryId, body),
    onSuccess: () => onReordered?.(),
    onError: (error) => {
      toast.danger(apiErrorMessage(error, 'Could not reorder. Please try again.'));
    },
  });
}
