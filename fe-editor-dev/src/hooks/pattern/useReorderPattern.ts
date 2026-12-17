'use client';

import { useMutation } from '@tanstack/react-query';
import toast from '@/components/system/Toast/Toast';
import { reorderPattern } from '@/lib/services/pattern.service';
import type { ReorderPatternBody, PatternRecord } from '@/types/element.types';
import { apiErrorMessage } from '@/utils/apiError.util';

interface UseReorderPatternOptions {
  libraryId: number | string;
  collectionId: number | string;
  onReordered?: () => void;
}

export function reorderPatternPayload(
  patterns: PatternRecord[],
  fromIndex: number,
  toIndex: number,
): ReorderPatternBody {
  const moved = patterns[fromIndex];
  const rest = patterns.filter((_, index) => index !== fromIndex);
  const prev = rest[toIndex - 1];
  const next = rest[toIndex];

  return {
    patternId: moved.id,
    ...(prev ? { prevId: prev.id, prevOrder: prev.numericalOrder } : {}),
    ...(next ? { nextId: next.id, nextOrder: next.numericalOrder } : {}),
  };
}

export function useReorderPattern({
  libraryId,
  collectionId,
  onReordered,
}: UseReorderPatternOptions) {
  return useMutation({
    mutationKey: ['reorder-pattern', String(libraryId), String(collectionId), 'no-message'],
    mutationFn: (body: ReorderPatternBody) => reorderPattern(libraryId, collectionId, body),
    onSuccess: () => onReordered?.(),
    onError: (error) => {
      toast.danger(apiErrorMessage(error, 'Could not reorder. Please try again.'));
    },
  });
}
