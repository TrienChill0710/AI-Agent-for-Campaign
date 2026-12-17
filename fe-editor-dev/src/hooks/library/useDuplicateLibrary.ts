'use client';

import { useMutation } from '@tanstack/react-query';
import toast from '@/components/system/Toast/Toast';
import { duplicateLibrary } from '@/lib/services/library.service';
import { apiErrorMessage } from '@/utils/apiError.util';

interface UseDuplicateLibraryOptions {
  onDuplicated?: () => void;
}

export function useDuplicateLibrary({ onDuplicated }: UseDuplicateLibraryOptions = {}) {
  return useMutation({
    mutationKey: ['duplicate-library', 'no-message'],
    mutationFn: (id: number | string) => duplicateLibrary(id),
    onSuccess: () => onDuplicated?.(),
    onError: (error) => {
      toast.danger(apiErrorMessage(error, 'Duplicate failed. Please try again.'));
    },
  });
}
