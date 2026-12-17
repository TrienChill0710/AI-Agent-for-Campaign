'use client';

import { useMutation } from '@tanstack/react-query';
import toast from '@/components/system/Toast/Toast';
import { deleteLibrary } from '@/lib/services/library.service';
import { apiErrorMessage } from '@/utils/apiError.util';

interface UseDeleteLibraryOptions {
  onDeleted?: () => void;
}

export function useDeleteLibrary({ onDeleted }: UseDeleteLibraryOptions = {}) {
  return useMutation({
    mutationKey: ['delete-library', 'no-message'],
    mutationFn: (ids: Array<number | string>) => Promise.all(ids.map((id) => deleteLibrary(id))),
    onSuccess: (_data, ids) => {
      toast.success(ids.length > 1 ? `${ids.length} libraries deleted` : 'Library deleted');
      onDeleted?.();
    },
    onError: (error) => {
      toast.danger(apiErrorMessage(error, 'Delete failed. Please try again.'));
    },
  });
}
