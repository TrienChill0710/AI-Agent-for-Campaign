'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import toast from '@/components/system/Toast/Toast';
import { TAG_LIST_QUERY_KEY } from '@/hooks/tag/useTagList';
import { createTag } from '@/lib/services/tag.service';
import { apiErrorMessage } from '@/utils/apiError.util';

interface UseCreateTagOptions {
  onCreated?: () => void;
}

export function useCreateTag({ onCreated }: UseCreateTagOptions = {}) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: ['create-tag', 'no-message'],
    mutationFn: (name: string) => createTag({ name }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [TAG_LIST_QUERY_KEY] });
      onCreated?.();
    },
    onError: (error) => {
      toast.danger(apiErrorMessage(error, 'Failed to update tag. Please try again.'));
    },
  });
}
