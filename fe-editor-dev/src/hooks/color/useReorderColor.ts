'use client';

import { useMutation } from '@tanstack/react-query';
import toast from '@/components/system/Toast/Toast';
import { reorderColor } from '@/lib/services/color.service';
import type { ReorderColorBody, ColorRecord } from '@/types/element.types';
import { apiErrorMessage } from '@/utils/apiError.util';

interface UseReorderColorOptions {
  libraryId: number | string;
  collectionId: number | string;
  onReordered?: () => void;
}

export function reorderColorPayload(
  colors: ColorRecord[],
  fromIndex: number,
  toIndex: number,
): ReorderColorBody {
  const moved = colors[fromIndex];
  const rest = colors.filter((_, index) => index !== fromIndex);
  const prev = rest[toIndex - 1];
  const next = rest[toIndex];

  return {
    colorId: moved.id,
    ...(prev ? { prevId: prev.id, prevOrder: prev.numericalOrder } : {}),
    ...(next ? { nextId: next.id, nextOrder: next.numericalOrder } : {}),
  };
}

export function useReorderColor({ libraryId, collectionId, onReordered }: UseReorderColorOptions) {
  return useMutation({
    mutationKey: ['reorder-color', String(libraryId), String(collectionId), 'no-message'],
    mutationFn: (body: ReorderColorBody) => reorderColor(libraryId, collectionId, body),
    onSuccess: () => onReordered?.(),
    onError: (error) => {
      toast.danger(apiErrorMessage(error, 'Could not reorder. Please try again.'));
    },
  });
}
