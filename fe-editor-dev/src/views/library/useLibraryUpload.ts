'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useRef } from 'react';
import toast from '@/components/system/Toast/Toast';
import { useCreateCliparts } from '@/hooks/clipart/useCreateCliparts';
import { refreshListOnly } from '@/hooks/collection/invalidateCollectionSurfaces';
import { useCreateCollection } from '@/hooks/collection/useCreateCollection';
import { assetUploadFormats } from '@/constants/assets.constant';
import type { UploadedFileData } from '@/interfaces/fileUpload.interface';
import { useUpload } from '@/hooks/upload/useUpload';
import { rejectedUploadRows, screenAssetUpload, screenForPolicy } from '@/utils/assetUpload.util';
import {
  clipartsFromUploads,
  groupUploadsByFolder,
  NEW_COLLECTION_NAME,
  UNCATEGORIZED_COLLECTION,
} from '@/utils/clipart.util';

/** Uploads on the clipart library screen land in new collections, one per picked folder. */
export function useLibraryUpload(libraryId: string) {
  const queryClient = useQueryClient();
  /** Set for files dropped onto a collection card, which take them in place of new collections. */
  const dropCollectionRef = useRef<number | null>(null);
  const dropNameRef = useRef<string | undefined>(undefined);

  const createCollection = useCreateCollection({ libraryId });
  const createCliparts = useCreateCliparts({ libraryId, refreshOnCreate: false });

  const createCollectionFrom = async (uploadedFiles: UploadedFileData[]) => {
    if (uploadedFiles.length === 0) return;

    const into = dropCollectionRef.current;
    dropCollectionRef.current = null;

    try {
      if (into !== null) {
        await createCliparts.mutateAsync({
          collectionId: into,
          cliparts: clipartsFromUploads(uploadedFiles),
        });
        return;
      }
      for (const group of groupUploadsByFolder(uploadedFiles)) {
        const collection = await createCollection.mutateAsync(
          group.name ? { name: group.name } : {},
        );
        await createCliparts.mutateAsync({
          collectionId: collection.id,
          cliparts: clipartsFromUploads(group.files),
        });
      }
    } catch (error) {
      console.error('Error uploading cliparts:', error);
    } finally {
      refreshListOnly(queryClient, 'collections');
    }
  };

  const destinationOf = useCallback((file: File, batch: File[]) => {
    if (dropNameRef.current) return dropNameRef.current;
    const folder = file.webkitRelativePath.split('/')[0]?.trim();
    if (folder) return folder;
    return batch.some((item) => item.webkitRelativePath)
      ? UNCATEGORIZED_COLLECTION
      : NEW_COLLECTION_NAME;
  }, []);

  const fileUpload = useUpload({
    screen: screenForPolicy(assetUploadFormats.clipart),
    summary: true,
    onAllCompleted: createCollectionFrom,
    destinationOf,
  });
  const { handleFilesSelected } = fileUpload;

  const dropFiles = useCallback(
    async (files: File[], collectionId: number | null, collectionName?: string) => {
      const { valid, rejected, error } = await screenAssetUpload(files, assetUploadFormats.clipart);
      if (error && !rejected.length) toast.danger(error);
      const rows = rejectedUploadRows(rejected, assetUploadFormats.clipart);
      if (!valid.length) {
        handleFilesSelected([], rows);
        return;
      }
      dropCollectionRef.current = collectionId;
      dropNameRef.current = collectionName;
      handleFilesSelected(valid, rows);
      dropNameRef.current = undefined;
    },
    [handleFilesSelected],
  );

  return { ...fileUpload, dropFiles, accept: assetUploadFormats.clipart.accept };
}
