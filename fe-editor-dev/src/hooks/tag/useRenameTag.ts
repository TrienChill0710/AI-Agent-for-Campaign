'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import toast from '@/components/system/Toast/Toast';
import { syncTagChange } from '@/hooks/tag/syncTagChange';
import { updateTag } from '@/lib/services/tag.service';
import { apiErrorMessage } from '@/utils/apiError.util';

interface UseRenameTagOptions {
  onRenamed?: () => void;
}

export function useRenameTag({ onRenamed }: UseRenameTagOptions = {}) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: ['rename-tag', 'no-message'],
    mutationFn: ({ id, name }: { id: number | string; name: string }) => updateTag(id, { name }),
    onSuccess: (_saved, { id, name }) => {
      syncTagChange(queryClient, (tags) =>
        tags.map((tag) => (String(tag.id) === String(id) ? { ...tag, name } : tag)),
      );
      onRenamed?.();
    },
    onError: (error) => {
      toast.danger(apiErrorMessage(error, 'Failed to update tag. Please try again.'));
    },
  });
}
