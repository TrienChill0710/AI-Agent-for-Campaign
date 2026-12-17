'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import toast from '@/components/system/Toast/Toast';
import { patchItemInLists } from '@/hooks/assets/patchItemInLists';
import { updateLibrary } from '@/lib/services/library.service';
import { apiErrorMessage } from '@/utils/apiError.util';

interface UseRenameLibraryOptions {
  onRenamed?: () => void;
}

export function useRenameLibrary({ onRenamed }: UseRenameLibraryOptions = {}) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: ['rename-library', 'no-message'],
    mutationFn: ({ id, name }: { id: number | string; name: string }) =>
      updateLibrary(id, { name }),
    onSuccess: (updated) => {
      patchItemInLists(queryClient, 'libraries', updated);
      onRenamed?.();
    },
    onError: (error) => {
      toast.danger(apiErrorMessage(error, 'Rename failed. Please try again.'));
    },
  });
}
