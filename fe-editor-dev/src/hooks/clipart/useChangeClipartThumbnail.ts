'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import toast from '@/components/system/Toast/Toast';
import { CLIPART_QUERY_KEY } from '@/hooks/clipart/invalidateClipartSurfaces';
import { patchItemInLists } from '@/hooks/assets/patchItemInLists';
import { uploadMutation } from '@/lib/upload/typedUpload';
import { updateClipart } from '@/lib/services/clipart.service';
import type { ThumbnailValue } from '@/components/library/ChangeThumbnailModal';
import { apiErrorMessage } from '@/utils/apiError.util';
import { thumbnailFields } from '@/utils/thumbnailFields.util';

interface UseChangeClipartThumbnailOptions {
  libraryId: number | string;
  onChanged?: () => void;
}

interface ChangeClipartThumbnailVariables {
  collectionId: number | string;
  id: number | string;
  value: ThumbnailValue;
}

export function useChangeClipartThumbnail({
  libraryId,
  onChanged,
}: UseChangeClipartThumbnailOptions) {
  const queryClient = useQueryClient();
  const upload = useMutation({
    ...uploadMutation('image'),
    mutationKey: ['upload-image', 'no-message'],
  });

  return useMutation({
    mutationKey: ['change-clipart-thumbnail', String(libraryId), 'no-message'],
    mutationFn: async ({ collectionId, id, value }: ChangeClipartThumbnailVariables) => {
      const fields = await thumbnailFields(
        value,
        async (file, variant) => (await upload.mutateAsync({ files: [file], variant }))[0].mediaId,
      );
      return updateClipart(libraryId, collectionId, id, fields);
    },
    onSuccess: (updated) => {
      patchItemInLists(queryClient, CLIPART_QUERY_KEY, updated);
      onChanged?.();
    },
    onError: (error) => {
      toast.danger(apiErrorMessage(error, 'Failed to update thumbnail. Please try again.'));
    },
  });
}
