'use client';

import { useMutation } from '@tanstack/react-query';
import { useCallback } from 'react';
import {
  artworkAssetsControllerDeleteMutation,
  uploadArtworkAssetsMutation,
} from '@/lib/api/@tanstack/react-query.gen';
import type {
  ArtworkAssetResponseDto,
  UploadArtworkAssetsBodyDto,
  UploadArtworkAssetsData,
} from '@/lib/api/types.gen';
import { stageFiles } from '@/lib/services/upload.service';
import { useArtworkRouteId } from '@/hooks/artwork/editor/useArtworkRouteId';
import { UserFacingError } from '@/utils/apiError.util';

export type UploadedArtworkAsset = {
  id: number;
  name: string;
  url: string;
  isMonochrome: boolean;
};

export type ArtworkAssetKind = UploadArtworkAssetsData['query']['type'];

export function toUploadedArtworkAsset(asset: ArtworkAssetResponseDto): UploadedArtworkAsset {
  return {
    id: asset.id,
    name: asset.name || asset.media.fileName,
    url: asset.media.fileUrl,
    isMonochrome: asset.colorType === 'single_color',
  };
}

export function useArtworkAssetMutations({
  kind,
  uploadKey,
  deleteKey,
  missingArtworkMessage,
}: {
  kind: ArtworkAssetKind;
  uploadKey: string;
  deleteKey: string;
  missingArtworkMessage: string;
}) {
  const artworkId = useArtworkRouteId();
  const { mutateAsync: uploadAsset } = useMutation({
    ...uploadArtworkAssetsMutation(),
    mutationKey: [uploadKey],
  });
  const { mutateAsync: deleteAsset } = useMutation({
    ...artworkAssetsControllerDeleteMutation(),
    mutationKey: [deleteKey],
  });

  const upload = useCallback(
    async (
      file: File,
      extraBody?: Pick<UploadArtworkAssetsBodyDto, 'colorType'>,
    ): Promise<UploadedArtworkAsset> => {
      if (artworkId === null) throw new UserFacingError(missingArtworkMessage);
      const files = await stageFiles(kind, [file]);
      const response = await uploadAsset({
        body: { ...extraBody, files },
        path: { artworkId },
        query: { type: kind },
      });
      const result = response.data[0];
      if (!result) throw new Error('Upload returned no asset.');
      return toUploadedArtworkAsset(result.asset);
    },
    [artworkId, kind, uploadAsset, missingArtworkMessage],
  );

  const remove = useCallback(
    async (id: number): Promise<void> => {
      if (artworkId === null) return;
      await deleteAsset({ path: { artworkId, id } });
    },
    [artworkId, deleteAsset],
  );

  return { artworkId, canUpload: artworkId !== null, upload, remove };
}
