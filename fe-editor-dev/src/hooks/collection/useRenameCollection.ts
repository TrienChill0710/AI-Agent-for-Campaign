'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import toast from '@/components/system/Toast/Toast';
import { patchItemInLists } from '@/hooks/assets/patchItemInLists';
import { updateCollection } from '@/lib/services/collection.service';
import { apiErrorMessage } from '@/utils/apiError.util';

interface UseRenameCollectionOptions {
  libraryId: number | string;
  onRenamed?: () => void;
}

export function useRenameCollection({ libraryId, onRenamed }: UseRenameCollectionOptions) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: ['rename-collection', String(libraryId), 'no-message'],
    mutationFn: ({ id, name }: { id: number | string; name: string }) =>
      updateCollection(libraryId, id, { name }),
    onSuccess: (updated) => {
      patchItemInLists(queryClient, 'collections', updated);
      onRenamed?.();
    },
    onError: (error) => {
      toast.danger(apiErrorMessage(error, 'Rename failed. Please try again.'));
    },
  });
}
