'use client';

import { useMutation } from '@tanstack/react-query';
import toast from '@/components/system/Toast/Toast';
import { createCollection } from '@/lib/services/collection.service';
import type { CreateCollectionBody } from '@/types/library.types';
import { apiErrorMessage } from '@/utils/apiError.util';

interface UseCreateCollectionOptions {
  libraryId: number | string;
  onCreated?: () => void;
}

export function useCreateCollection({ libraryId, onCreated }: UseCreateCollectionOptions) {
  return useMutation({
    mutationKey: ['create-collection', String(libraryId), 'no-message'],
    mutationFn: (body: CreateCollectionBody = {}) => createCollection(libraryId, body),
    onSuccess: () => onCreated?.(),
    onError: (error) => {
      toast.danger(apiErrorMessage(error, 'Create failed. Please try again.'));
    },
  });
}
