import { useCallback } from 'react';
import toast from '@/components/system/Toast/Toast';
import { useCreateCliparts } from '@/hooks/clipart/useCreateCliparts';
import type { UploadedFileData } from '@/interfaces/fileUpload.interface';
import { useUpload } from '@/hooks/upload/useUpload';
import { assetUploadFormats } from '@/constants/assets.constant';
import { rejectedUploadRows, screenAssetUpload, screenForPolicy } from '@/utils/assetUpload.util';
import { clipartsFromUploads } from '@/utils/clipart.util';

interface UseAddClipartToCollectionOptions {
  libraryId: number;
  collectionId: number;
}

export function useAddClipartToCollection({
  libraryId,
  collectionId,
}: UseAddClipartToCollectionOptions) {
  const createClipartsMutation = useCreateCliparts({ libraryId, collectionId });

  // Handle adding cliparts after upload completes
  const handleAddCliparts = async (uploadedFiles: UploadedFileData[]) => {
    if (uploadedFiles.length === 0) return;

    try {
      await createClipartsMutation.mutateAsync({ cliparts: clipartsFromUploads(uploadedFiles) });
    } catch (error) {
      console.error('Error adding cliparts:', error);
    }
  };

  const fileUpload = useUpload({
    screen: screenForPolicy(assetUploadFormats.clipart),
    summary: true,
    onAllCompleted: handleAddCliparts,
  });

  const { handleFilesSelected } = fileUpload;
  const dropFiles = useCallback(
    async (files: File[]) => {
      const { valid, rejected, error } = await screenAssetUpload(files, assetUploadFormats.clipart);
      if (error && !rejected.length) toast.danger(error);
      handleFilesSelected(valid, rejectedUploadRows(rejected, assetUploadFormats.clipart));
    },
    [handleFilesSelected],
  );

  return {
    ...fileUpload,
    dropFiles,
    accept: assetUploadFormats.clipart.accept,
    isUpdating: createClipartsMutation.isPending,
  };
}
