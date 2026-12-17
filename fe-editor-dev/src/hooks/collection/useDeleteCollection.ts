'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import toast from '@/components/system/Toast/Toast';
import { dropCollectionQueries } from '@/hooks/collection/dropCollectionQueries';
import { deleteCollection } from '@/lib/services/collection.service';
import { apiErrorMessage } from '@/utils/apiError.util';

interface UseDeleteCollectionOptions {
  libraryId: number | string;
  onDeleted?: () => void;
}

/** Takes a list, so one card and a multi-selection share the same mutation. */
export function useDeleteCollection({ libraryId, onDeleted }: UseDeleteCollectionOptions) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: ['delete-collection', String(libraryId), 'no-message'],
    mutationFn: (ids: Array<number | string>) =>
      Promise.all(ids.map((id) => deleteCollection(libraryId, id))),
    onSuccess: (_data, ids) => {
      dropCollectionQueries(queryClient, libraryId, ids);
      toast.success(ids.length > 1 ? `${ids.length} collections deleted` : 'Collection deleted');
      onDeleted?.();
    },
    onError: (error) => {
      toast.danger(apiErrorMessage(error, 'Delete failed. Please try again.'));
    },
  });
}
