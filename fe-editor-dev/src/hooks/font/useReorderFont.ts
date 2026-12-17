'use client';

import { useMutation } from '@tanstack/react-query';
import toast from '@/components/system/Toast/Toast';
import { reorderFont } from '@/lib/services/font.service';
import type { ReorderFontBody, FontRecord } from '@/types/element.types';
import { apiErrorMessage } from '@/utils/apiError.util';

interface UseReorderFontOptions {
  libraryId: number | string;
  collectionId: number | string;
  onReordered?: () => void;
}

/** Builds the neighbour payload from the list the grid already renders. */
export function reorderFontPayload(
  fonts: FontRecord[],
  fromIndex: number,
  toIndex: number,
): ReorderFontBody {
  const moved = fonts[fromIndex];
  const rest = fonts.filter((_, index) => index !== fromIndex);
  const prev = rest[toIndex - 1];
  const next = rest[toIndex];

  return {
    fontId: moved.id,
    ...(prev ? { prevId: prev.id, prevOrder: prev.numericalOrder } : {}),
    ...(next ? { nextId: next.id, nextOrder: next.numericalOrder } : {}),
  };
}

export function useReorderFont({ libraryId, collectionId, onReordered }: UseReorderFontOptions) {
  return useMutation({
    mutationKey: ['reorder-font', String(libraryId), String(collectionId), 'no-message'],
    mutationFn: (body: ReorderFontBody) => reorderFont(libraryId, collectionId, body),
    onSuccess: () => onReordered?.(),
    onError: (error) => {
      toast.danger(apiErrorMessage(error, 'Could not reorder. Please try again.'));
    },
  });
}
