'use client';

import { useMutation } from '@tanstack/react-query';
import toast from '@/components/system/Toast/Toast';
import { duplicateCollection } from '@/lib/services/collection.service';
import { apiErrorMessage } from '@/utils/apiError.util';

interface UseDuplicateCollectionOptions {
  libraryId: number | string;
  onDuplicated?: () => void;
}

export function useDuplicateCollection({ libraryId, onDuplicated }: UseDuplicateCollectionOptions) {
  return useMutation({
    mutationKey: ['duplicate-collection', String(libraryId), 'no-message'],
    mutationFn: (ids: Array<number | string>) =>
      Promise.all(ids.map((id) => duplicateCollection(libraryId, id))),
    onSuccess: () => onDuplicated?.(),
    onError: (error) => {
      toast.danger(apiErrorMessage(error, 'Duplicate failed. Please try again.'));
    },
  });
}
