'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import toast from '@/components/system/Toast/Toast';
import { invalidateColorSurfaces } from '@/hooks/color/invalidateColorSurfaces';
import { createColors } from '@/lib/services/color.service';
import type { CreateColorItem } from '@/types/element.types';
import { apiErrorMessage } from '@/utils/apiError.util';

interface UseCreateColorsOptions {
  libraryId: number | string;
  collectionId: number | string;
  onCreated?: () => void;
}

export function useCreateColors({ libraryId, collectionId, onCreated }: UseCreateColorsOptions) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: ['create-colors', String(libraryId), String(collectionId), 'no-message'],
    mutationFn: (colors: CreateColorItem[]) => createColors(libraryId, collectionId, colors),
    onSuccess: () => {
      invalidateColorSurfaces(queryClient);
      onCreated?.();
    },
    onError: (error) => {
      toast.danger(apiErrorMessage(error, 'Upload failed. Please try again.'));
    },
  });
}
