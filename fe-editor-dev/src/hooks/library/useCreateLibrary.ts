'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import toast from '@/components/system/Toast/Toast';
import { libraryDetailQueryKey } from '@/hooks/library/useLibrary';
import { createLibrary } from '@/lib/services/library.service';
import { apiErrorMessage } from '@/utils/apiError.util';
import type { CreateLibraryBody, LibraryRecord } from '@/types/library.types';

interface UseCreateLibraryOptions {
  onCreated?: (library: LibraryRecord) => void;
}

export function useCreateLibrary({ onCreated }: UseCreateLibraryOptions = {}) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: ['create-library', 'no-message'],
    mutationFn: (body: CreateLibraryBody) => createLibrary(body),
    onSuccess: (library) => {
      toast.success('Library created', library.name);
      onCreated?.(library);
      // A new library is opened straight away; what it is, and that it is empty, is already
      // known. Set last, so the refresh the caller runs does not mark it stale again.
      queryClient.setQueryData(libraryDetailQueryKey(library.id), library);
    },
    onError: (error) => {
      toast.danger(apiErrorMessage(error, 'Failed to create library. Please try again.'));
    },
  });
}
