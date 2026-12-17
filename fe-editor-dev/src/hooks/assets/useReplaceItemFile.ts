'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import toast from '@/components/system/Toast/Toast';
import { assetUploadFormats } from '@/constants/assets.constant';
import { patchItemInLists } from '@/hooks/assets/patchItemInLists';
import { updateClipart } from '@/lib/services/clipart.service';
import { updateFont } from '@/lib/services/font.service';
import { updatePattern } from '@/lib/services/pattern.service';
import { uploadFile } from '@/lib/services/upload.service';
import { updateVector } from '@/lib/services/vector.service';
import type { UploadKind, UploadOptions } from '@/types/upload.types';
import { apiErrorMessage } from '@/utils/apiError.util';
import { rejectionMessage, rejectUpload } from '@/utils/assetUpload.util';
import { uploadRejectionMessage, validateUploadFile } from '@/utils/uploadValidation.util';
import { thumbnailToFile } from '@/utils/thumbnail.util';

export type ReplaceableItemType = 'clipart' | 'vector' | 'pattern' | 'font';

type Id = number | string;
type ReplaceBody = { mediaId?: number; thumbnailMediaId?: number | null };
type Updated = { id: number | string; media?: { id: number } | null };

const UPLOAD: Record<
  ReplaceableItemType,
  { kind: Extract<UploadKind, 'image' | 'vector' | 'pattern' | 'font'>; options?: UploadOptions }
> = {
  clipart: { kind: 'image', options: { variant: 'original' } },
  vector: { kind: 'vector' },
  pattern: { kind: 'pattern' },
  font: { kind: 'font' },
};

// The update DTOs do not list `mediaId` yet; BE has said the update endpoint will take it.
const UPDATE: Record<
  ReplaceableItemType,
  (libraryId: Id, collectionId: Id, id: Id, body: ReplaceBody) => Promise<Updated>
> = {
  clipart: (...args) => updateClipart(...(args as Parameters<typeof updateClipart>)),
  vector: (...args) => updateVector(...(args as Parameters<typeof updateVector>)),
  pattern: (...args) => updatePattern(...(args as Parameters<typeof updatePattern>)),
  font: (...args) => updateFont(...(args as Parameters<typeof updateFont>)),
};

const ITEM_QUERY_KEY: Record<ReplaceableItemType, string> = {
  clipart: 'cliparts',
  vector: 'vectors',
  pattern: 'patterns',
  font: 'fonts',
};

export const REPLACE_UNAVAILABLE = 'Replace is not available yet. Please try again later.';

/** A thumbnail must be its own `thumbnail` media, so the new picture is uploaded again as one. */
const uploadThumbnail = async (file: File) => {
  const imageUrl = URL.createObjectURL(file);
  try {
    const name = file.name.replace(/\.[^./]+$/, '') || file.name;
    const thumbnail = await thumbnailToFile(
      { mode: 'image', imageUrl, offset: { x: 0, y: 0 }, zoom: 1 },
      name,
      1,
      file,
    );
    return uploadFile('image', thumbnail, { variant: 'thumbnail' });
  } finally {
    URL.revokeObjectURL(imageUrl);
  }
};

interface ReplaceVariables {
  collectionId: Id;
  id: Id;
  file: File;
}

export function useReplaceItemFile(type: ReplaceableItemType, libraryId: Id) {
  const queryClient = useQueryClient();
  const policy = assetUploadFormats[type];

  const mutation = useMutation({
    mutationKey: ['replace-item-file', type, String(libraryId), 'no-message'],
    mutationFn: async ({ collectionId, id, file }: ReplaceVariables) => {
      // The thumbnail follows the new file; a font file cannot be one, so its thumbnail is cleared.
      const keepsThumbnail = type === 'pattern';
      const [uploaded, thumbnail] = await Promise.all([
        uploadFile(UPLOAD[type].kind, file, UPLOAD[type].options),
        type === 'font' || keepsThumbnail ? null : uploadThumbnail(file),
      ]);
      const mediaId = uploaded.mediaId;
      const updated = await UPDATE[type](libraryId, collectionId, id, {
        mediaId,
        ...(keepsThumbnail ? {} : { thumbnailMediaId: thumbnail?.mediaId ?? null }),
      });
      // Until the API takes `mediaId` it answers 200 and keeps the old file, so check.
      if (updated?.media?.id !== mediaId) throw new Error(REPLACE_UNAVAILABLE);
      return updated;
    },
    onSuccess: (updated) => patchItemInLists(queryClient, ITEM_QUERY_KEY[type], updated),
    onError: (error) => {
      toast.danger(apiErrorMessage(error, 'Replace failed. Please try again.'));
    },
  });

  const replace = async (variables: ReplaceVariables) => {
    const rejection = rejectUpload(variables.file, policy);
    if (rejection) {
      toast.danger(rejectionMessage(variables.file, rejection, policy));
      return false;
    }
    const kind = UPLOAD[type].kind;
    const guardRejection = await validateUploadFile(kind, variables.file);
    if (guardRejection) {
      toast.danger(uploadRejectionMessage(kind, guardRejection));
      return false;
    }
    return mutation.mutateAsync(variables).then(
      () => true,
      () => false,
    );
  };

  return { replace, accept: policy.accept, isReplacing: mutation.isPending };
}
