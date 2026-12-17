'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import toast from '@/components/system/Toast/Toast';
import { CLIPART_QUERY_KEY } from '@/hooks/clipart/invalidateClipartSurfaces';
import { patchItemInLists } from '@/hooks/assets/patchItemInLists';
import { updateClipart } from '@/lib/services/clipart.service';
import { apiErrorMessage } from '@/utils/apiError.util';

interface UseUpdateClipartOptions {
  libraryId: number | string;
  onUpdated?: () => void;
}

interface UpdateClipartVariables {
  collectionId: number | string;
  id: number | string;
  name: string;
}

export function useUpdateClipart({ libraryId, onUpdated }: UseUpdateClipartOptions) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: ['update-clipart', String(libraryId), 'no-message'],
    mutationFn: ({ collectionId, id, name }: UpdateClipartVariables) =>
      updateClipart(libraryId, collectionId, id, { name }),
    onSuccess: (updated) => {
      patchItemInLists(queryClient, CLIPART_QUERY_KEY, updated);
      onUpdated?.();
    },
    onError: (error) => {
      toast.danger(apiErrorMessage(error, 'Rename failed. Please try again.'));
    },
  });
}
