'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import toast from '@/components/system/Toast/Toast';
import { syncTagChange } from '@/hooks/tag/syncTagChange';
import { deleteTag } from '@/lib/services/tag.service';
import { apiErrorMessage } from '@/utils/apiError.util';

interface UseDeleteTagOptions {
  onDeleted?: () => void;
}

export function useDeleteTag({ onDeleted }: UseDeleteTagOptions = {}) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: ['delete-tag', 'no-message'],
    mutationFn: (id: number | string) => deleteTag(id),
    onSuccess: (_deleted, id) => {
      syncTagChange(queryClient, (tags) => tags.filter((tag) => String(tag.id) !== String(id)));
      onDeleted?.();
    },
    onError: (error) => {
      toast.danger(apiErrorMessage(error, 'Failed to update tag. Please try again.'));
    },
  });
}
