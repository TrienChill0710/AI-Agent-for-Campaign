'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import toast from '@/components/system/Toast/Toast';
import { patchItemInLists } from '@/hooks/assets/patchItemInLists';
import { TAG_LIST_QUERY_KEY } from '@/hooks/tag/useTagList';
import { addCollectionTags } from '@/lib/services/collection.service';
import type { AddCollectionTagsBody } from '@/types/library.types';
import { apiErrorMessage } from '@/utils/apiError.util';

interface UseCollectionTagsOptions {
  libraryId: number | string;
}

/**
 * One endpoint covers both adding and removing: it stores the set you send and returns it, so
 * the collection on screen is patched with that set and nothing else is requested. The tag list
 * reloads only when this call created a tag.
 */
export function useCollectionTags({ libraryId }: UseCollectionTagsOptions) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: ['collection-tags', String(libraryId), 'no-message'],
    mutationFn: ({ id, ...body }: AddCollectionTagsBody & { id: number | string }) =>
      addCollectionTags(libraryId, id, body),
    onSuccess: (tags, { id, tagName }) => {
      const updated = { id: Number(id), tags };
      patchItemInLists(queryClient, 'collections', updated);
      queryClient.invalidateQueries({ queryKey: ['libraries'], refetchType: 'none' });
      if (tagName) queryClient.invalidateQueries({ queryKey: [TAG_LIST_QUERY_KEY] });
    },
    onError: (error) => {
      toast.danger(apiErrorMessage(error, 'Failed to update tag. Please try again.'));
    },
  });
}
