'use client';

import { useMutation } from '@tanstack/react-query';
import toast from '@/components/system/Toast/Toast';
import type { SwatchGradient } from '@/interfaces/colorAsset.interface';
import { uploadMutation } from '@/lib/upload/typedUpload';
import { apiErrorMessage } from '@/utils/apiError.util';
import { THUMBNAIL_SIZE, thumbnailToFile } from '@/utils/thumbnail.util';

export function useColorThumbnail() {
  const upload = useMutation({
    ...uploadMutation('image'),
    mutationKey: ['upload-image', 'no-message'],
  });

  /** Throws on failure, for callers that report it themselves. */
  const uploadImage = async (file: File, variant: 'thumbnail' | 'original') =>
    (await upload.mutateAsync({ files: [file], variant }))[0].mediaId;

  /** A picture the user chose in the thumbnail editor; undefined when the upload failed. */
  const uploadFile = async (file: File) => {
    try {
      const [uploaded] = await upload.mutateAsync({ files: [file], variant: 'thumbnail' });
      return uploaded.mediaId;
    } catch (error) {
      toast.danger(apiErrorMessage(error, 'Failed to update thumbnail. Please try again.'));
      return undefined;
    }
  };

  /** The swatch FE draws for a colour; silently absent when it could not be made. */
  const uploadSwatch = async (
    hex: string,
    opacity: number,
    name: string,
    gradient?: SwatchGradient,
  ) => {
    try {
      const file = await thumbnailToFile(
        {
          mode: 'color',
          color: hex,
          colorOpacity: opacity,
          gradient,
          offset: { x: 0, y: 0 },
          zoom: 1,
        },
        name,
        THUMBNAIL_SIZE,
      );
      const [uploaded] = await upload.mutateAsync({ files: [file], variant: 'thumbnail' });
      return uploaded.mediaId;
    } catch {
      return undefined;
    }
  };

  return { uploadFile, uploadImage, uploadSwatch, isUploading: upload.isPending };
}
