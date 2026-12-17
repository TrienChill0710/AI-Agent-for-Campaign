'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import toast from '@/components/system/Toast/Toast';
import { patchItemInLists } from '@/hooks/assets/patchItemInLists';
import { uploadMutation } from '@/lib/upload/typedUpload';
import { updateCollection } from '@/lib/services/collection.service';
import type { ThumbnailValue } from '@/components/library/ChangeThumbnailModal';
import { apiErrorMessage } from '@/utils/apiError.util';
import { thumbnailFields } from '@/utils/thumbnailFields.util';

interface UseChangeCollectionThumbnailOptions {
  libraryId: number | string;
  onChanged?: () => void;
  /** A thumbnail FE redraws by itself must not shout when the API drops it. */
  silent?: boolean;
}

interface ChangeCollectionThumbnailVariables {
  id: number | string;
  value: ThumbnailValue;
}

export function useChangeCollectionThumbnail({
  libraryId,
  onChanged,
  silent = false,
}: UseChangeCollectionThumbnailOptions) {
  const queryClient = useQueryClient();
  const upload = useMutation({
    ...uploadMutation('image'),
    mutationKey: ['upload-image', 'no-message'],
  });

  const mutation = useMutation({
    mutationKey: ['change-collection-thumbnail', String(libraryId), 'no-message'],
    mutationFn: async ({ id, value }: ChangeCollectionThumbnailVariables) => {
      const fields = await thumbnailFields(
        value,
        async (file, variant) => (await upload.mutateAsync({ files: [file], variant }))[0].mediaId,
      );
      const collection = await updateCollection(libraryId, id, fields);

      // The API answers 200 even where it drops the field, so the picture it
      // sends back is what says whether the change really landed.
      if (collection.thumbnailMedia?.id !== fields.thumbnailMediaId) {
        if (silent) return null;
        throw new Error('The API does not store a collection thumbnail yet.');
      }
      return collection;
    },
    onSuccess: (collection) => {
      if (collection) patchItemInLists(queryClient, 'collections', collection);
      onChanged?.();
    },
    onError: (error) => {
      if (silent) return;
      const fallback =
        error instanceof Error && error.message
          ? error.message
          : 'Failed to update thumbnail. Please try again.';
      toast.danger(apiErrorMessage(error, fallback));
    },
  });

  return {
    changeThumbnail: (id: number | string, value: ThumbnailValue) =>
      mutation.mutateAsync({ id, value }).then(
        (collection) => collection !== null,
        () => false,
      ),
    isSavingThumbnail: mutation.isPending,
  };
}
