'use client';

import { useMutation } from '@tanstack/react-query';
import { useCallback, useRef, useState } from 'react';
import toast from '@/components/system/Toast/Toast';
import type { UploadFile } from '@/components/upload/UploadFileList';
import { assetUploadFormats } from '@/constants/assets.constant';
import { uploadMutation } from '@/lib/upload/typedUpload';
import type { UploadKind } from '@/types/upload.types';
import { apiErrorMessage } from '@/utils/apiError.util';
import {
  type AssetUploadPolicy,
  rejectedUploadRows,
  screenAssetUpload,
} from '@/utils/assetUpload.util';
import { UNCATEGORIZED_COLLECTION } from '@/utils/clipart.util';
import { removeFileExtension } from '@/utils/fileUpload.util';

const folderDestination = (file: File, batch: File[], fallback?: string) => {
  const folder = file.webkitRelativePath.split('/')[0]?.trim();
  if (folder) return folder;
  return batch.some((item) => item.webkitRelativePath) ? UNCATEGORIZED_COLLECTION : fallback;
};

/** The modules that upload here; clipart goes through useUpload. */
export type BulkUploadAssetType = Extract<UploadKind, 'vector' | 'font' | 'pattern' | 'character'>;

export interface UploadedAssetFile {
  id: number;
  fileName: string;
  originalName: string;
  relativePath?: string;
}

interface UploadOptions {
  failedCount?: number;
  collectionId?: number;
  destination?: string;
  rejected?: UploadFile[];
}

interface UseAssetUploadOptions {
  type: BulkUploadAssetType;
  /** `collectionId` is set when the files were dropped onto a collection card. */
  onUploaded: (files: UploadedAssetFile[], collectionId?: number) => unknown;
  /** Where a pick lands when it is not dropped onto a collection card. */
  newCollectionName?: string;
  summary?: boolean;
}

export function useAssetUpload({
  type,
  onUploaded,
  newCollectionName,
  summary = true,
}: UseAssetUploadOptions) {
  const format: AssetUploadPolicy = assetUploadFormats[type];
  const [uploadFiles, setUploadFiles] = useState<UploadFile[]>([]);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);
  const cancelledIdsRef = useRef(new Set<string>());

  const bulkMutation = useMutation({
    ...uploadMutation(type),
    mutationKey: ['upload-assets', type, 'no-message'],
  });

  const upload = useCallback(
    async (
      files: File[],
      { failedCount = 0, collectionId, destination, rejected = [] }: UploadOptions = {},
    ) => {
      const batch = Date.now();
      const ids = files.map((_, index) => `${batch}-${index}`);
      setUploadFiles([
        ...files.map((file, index) => ({
          id: ids[index],
          name: summary ? removeFileExtension(file.name) : file.name,
          status: 'uploading' as const,
          file,
          destination:
            newCollectionName !== undefined &&
            collectionId === undefined &&
            destination === newCollectionName
              ? folderDestination(file, files, destination)
              : destination,
        })),
        ...rejected,
      ]);
      const settle = (status: UploadFile['status'], error?: string) =>
        setUploadFiles((current) =>
          current.map((file) =>
            ids.includes(file.id) && file.status !== 'cancelled'
              ? { ...file, status, error }
              : file,
          ),
        );

      const uploaded: UploadedAssetFile[] = [];

      try {
        const response = await bulkMutation.mutateAsync({ files });
        uploaded.push(
          ...response.flatMap((media, index) =>
            cancelledIdsRef.current.has(ids[index])
              ? []
              : [
                  {
                    id: media.mediaId,
                    fileName: media.fileName,
                    originalName: media.fileName,
                    relativePath: files[index].webkitRelativePath || undefined,
                  },
                ],
          ),
        );

        settle('success');
        if (!summary && failedCount && format.partialMessage) {
          toast.warn(format.partialMessage(uploaded.length, failedCount));
        }
        if (!uploaded.length) return;
        const placed = await onUploaded(uploaded, collectionId);
        if (placed instanceof Map && placed.size) {
          setUploadFiles((current) =>
            current.map((file) => {
              const index = ids.indexOf(file.id);
              const target = index < 0 ? undefined : placed.get(response[index].mediaId);
              return target === undefined ? file : { ...file, collectionId: target };
            }),
          );
        }
      } catch (error) {
        const message = apiErrorMessage(error, 'Upload failed. Please try again.');
        settle('error', message);
        if (!summary) toast.danger(message);
      }
    },
    [bulkMutation, onUploaded, format, summary, newCollectionName],
  );

  const handleFileChange = useCallback(
    async (event: React.ChangeEvent<HTMLInputElement>) => {
      const input = event.target;
      const picked = Array.from(input.files ?? []);
      input.value = '';
      if (!picked.length) return;

      const { valid, failed, rejected, error } = await screenAssetUpload(picked, format, {
        fromFolder: input.hasAttribute('webkitdirectory'),
      });
      if (error && !(summary && rejected.length)) toast.danger(error);
      const rows = summary ? rejectedUploadRows(rejected, format) : [];
      if (valid.length) {
        upload(valid, {
          failedCount: failed.length,
          destination: newCollectionName,
          rejected: rows,
        });
      } else if (rows.length) {
        setUploadFiles(rows);
      }
    },
    [format, upload, newCollectionName, summary],
  );

  const dropFiles = useCallback(
    async (files: File[], collectionId: number | null, collectionName?: string) => {
      const { valid, failed, rejected, error } = await screenAssetUpload(files, format);
      if (error && !(summary && rejected.length)) toast.danger(error);
      const rows = summary ? rejectedUploadRows(rejected, format) : [];
      if (valid.length) {
        upload(valid, {
          failedCount: failed.length,
          collectionId: collectionId ?? undefined,
          destination: collectionName ?? newCollectionName,
          rejected: rows,
        });
      } else if (rows.length) {
        setUploadFiles(rows);
      }
    },
    [format, upload, newCollectionName, summary],
  );

  return {
    accept: format.accept,
    dropFiles,
    uploadFiles,
    imageInputRef,
    folderInputRef,
    handleFileChange,
    handleUploadImages: () => imageInputRef.current?.click(),
    handleUploadFolders: () => folderInputRef.current?.click(),
    cancelUploads: (ids: string[]) =>
      setUploadFiles((current) => {
        const next = current.map((file) => {
          if (!ids.includes(file.id) || file.status !== 'uploading') return file;
          cancelledIdsRef.current.add(file.id);
          return { ...file, status: 'cancelled' as const };
        });
        return next.every((file) => file.status === 'cancelled') ? [] : next;
      }),
    dismissUploadList: () =>
      setUploadFiles((current) => {
        for (const file of current) {
          if (summary && file.status === 'uploading') cancelledIdsRef.current.add(file.id);
        }
        return [];
      }),
    isUploading: bulkMutation.isPending,
  };
}
