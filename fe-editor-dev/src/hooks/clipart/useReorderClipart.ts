'use client';

import { useMutation } from '@tanstack/react-query';
import toast from '@/components/system/Toast/Toast';
import { reorderClipart } from '@/lib/services/clipart.service';
import type { ClipartRecord, ReorderClipartBody } from '@/types/library.types';
import { apiErrorMessage } from '@/utils/apiError.util';

interface UseReorderClipartOptions {
  libraryId: number | string;
  collectionId: number | string;
  onReordered?: () => void;
}

/** Builds the neighbour payload from the list the grid already renders. */
export function reorderClipartPayload(
  cliparts: ClipartRecord[],
  fromIndex: number,
  toIndex: number,
): ReorderClipartBody {
  const moved = cliparts[fromIndex];
  const rest = cliparts.filter((_, index) => index !== fromIndex);
  const prev = rest[toIndex - 1];
  const next = rest[toIndex];

  return {
    clipartId: moved.id,
    ...(prev ? { prevId: prev.id, prevOrder: prev.numericalOrder } : {}),
    ...(next ? { nextId: next.id, nextOrder: next.numericalOrder } : {}),
  };
}

export function useReorderClipart({
  libraryId,
  collectionId,
  onReordered,
}: UseReorderClipartOptions) {
  return useMutation({
    mutationKey: ['reorder-clipart', String(libraryId), String(collectionId), 'no-message'],
    mutationFn: (body: ReorderClipartBody) => reorderClipart(libraryId, collectionId, body),
    onSuccess: () => onReordered?.(),
    onError: (error) => {
      toast.danger(apiErrorMessage(error, 'Could not reorder. Please try again.'));
    },
  });
}
