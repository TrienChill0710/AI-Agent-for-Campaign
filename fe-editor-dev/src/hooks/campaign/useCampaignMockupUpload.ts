'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { UploadFile } from '@/components/upload/UploadFileList';
import { toast } from '@/components/system/Toast/Toast';
import {
  CAMPAIGN_MOCKUP_UPLOAD,
  CAMPAIGN_MOCKUP_UPLOAD_BULK_LIMIT,
} from '@/constants/campaign.constants';
import { MOCKUP_MAX_IMAGES } from '@/constants/format.constant';
import {
  mockupControllerFindAllInfiniteQueryKey,
  mockupControllerFindAllQueryKey,
} from '@/lib/api/@tanstack/react-query.gen';
import { Mockups, ProductImages } from '@/lib/api/sdk.gen';
import type { MockupResponseDto, ProductImageResponseDto } from '@/lib/api/types.gen';
import { uploadMutation } from '@/lib/upload/typedUpload';
import type { SelectionItem } from '@/types/campaign.types';
import type { UploadedMedia } from '@/types/upload.types';
import { uploadRejectionMessage, validateUploadFile } from '@/utils/uploadValidation.util';

interface UseCampaignMockupUploadOptions {
  onUploaded?: (item: SelectionItem) => void;
  onUploadFailed?: (itemId: string) => void;
}

const revokeIfObjectUrl = (url?: string) => {
  if (url?.startsWith('blob:')) URL.revokeObjectURL(url);
};

const isAbortError = (error: unknown) => error instanceof Error && error.name === 'AbortError';

const validateMockupFile = async (file: File): Promise<string | null> => {
  const reason = await validateUploadFile('image', file, CAMPAIGN_MOCKUP_UPLOAD);
  return reason ? uploadRejectionMessage('image', reason, CAMPAIGN_MOCKUP_UPLOAD) : null;
};

const createUploadId = () =>
  `uploaded-mockup-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

const mockupNameOf = (fileName: string) => fileName.replace(/\.[^.]+$/, '') || fileName;

async function createMockupsFromUploads(
  uploaded: UploadedMedia<'image'>[],
  signal: AbortSignal,
): Promise<Array<MockupResponseDto | null>> {
  const { data: imagesResponse } = await ProductImages.productImagesControllerBulkCreate({
    body: {
      items: uploaded.map((media) => ({
        name: mockupNameOf(media.fileName),
        type: 't_shirt',
        imageUrl: media.key,
      })),
    },
    signal,
    throwOnError: true,
  });
  const created = imagesResponse.data as ProductImageResponseDto | ProductImageResponseDto[];
  const productImages = Array.isArray(created) ? created : [created];

  return Promise.all(
    uploaded.map(async (media, index) => {
      const productImage =
        productImages.find((image) => image.imageUrl.includes(media.key)) ?? productImages[index];
      if (!productImage) return null;
      try {
        const { data } = await Mockups.mockupControllerCreate({
          body: {
            name: mockupNameOf(media.fileName),
            thumbnail: media.key,
            productImages: [{ productImageId: productImage.id }],
          },
          signal,
          throwOnError: true,
        });
        return data.data;
      } catch (error) {
        if (isAbortError(error)) throw error;
        console.error('Failed to create campaign mockup:', error);
        return null;
      }
    }),
  );
}

export function useCampaignMockupUpload({
  onUploaded,
  onUploadFailed,
}: UseCampaignMockupUploadOptions = {}) {
  const queryClient = useQueryClient();
  const [uploadedMockups, setUploadedMockups] = useState<SelectionItem[]>([]);
  const [summaryFiles, setSummaryFiles] = useState<UploadFile[]>([]);
  const [isSummaryOpen, setIsSummaryOpen] = useState(false);
  const uploadedMockupsRef = useRef<SelectionItem[]>([]);
  const abortControllerRef = useRef<AbortController | null>(null);
  const pendingCountRef = useRef(0);
  const upload = useMutation(uploadMutation('image'));

  useEffect(() => {
    uploadedMockupsRef.current = uploadedMockups;
  }, [uploadedMockups]);

  const revokeAll = useCallback(() => {
    for (const item of uploadedMockupsRef.current) revokeIfObjectUrl(item.thumbnail);
  }, []);

  const cancelUploads = useCallback(() => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    pendingCountRef.current = 0;
    setUploadedMockups((prev) => {
      for (const item of prev) if (item.uploading) revokeIfObjectUrl(item.thumbnail);
      return prev.filter((item) => !item.uploading);
    });
    setSummaryFiles([]);
    setIsSummaryOpen(false);
  }, []);

  const reset = useCallback(() => {
    cancelUploads();
    revokeAll();
    setUploadedMockups([]);
  }, [cancelUploads, revokeAll]);

  useEffect(() => revokeAll, [revokeAll]);

  const { mutateAsync: mutate } = upload;

  const markSummary = useCallback((ids: string[], status: UploadFile['status']) => {
    setSummaryFiles((prev) =>
      prev.map((file) => (ids.includes(file.id) ? { ...file, status } : file)),
    );
  }, []);

  const invalidateMockupLists = useCallback(() => {
    void queryClient.invalidateQueries({
      queryKey: mockupControllerFindAllQueryKey(),
      refetchType: 'none',
    });
    void queryClient.invalidateQueries({
      queryKey: mockupControllerFindAllInfiniteQueryKey(),
      refetchType: 'none',
    });
  }, [queryClient]);

  const resolveUploaded = useCallback(
    (pending: SelectionItem, mockup: MockupResponseDto, fileUrl: string) => {
      const uploadedItem: SelectionItem = {
        id: String(mockup.id),
        title: mockup.name,
        thumbnail: mockup.thumbnail ?? fileUrl,
        source: 'library',
        uploading: false,
      };
      setUploadedMockups((prev) =>
        prev.map((item) => (item.id === pending.id ? uploadedItem : item)),
      );
      revokeIfObjectUrl(pending.thumbnail);
      invalidateMockupLists();
      onUploaded?.(uploadedItem);
    },
    [invalidateMockupLists, onUploaded],
  );

  const resolveFailed = useCallback(
    (pending: SelectionItem) => {
      setUploadedMockups((prev) => prev.filter((item) => item.id !== pending.id));
      revokeIfObjectUrl(pending.thumbnail);
      onUploadFailed?.(pending.id);
    },
    [onUploadFailed],
  );

  const uploadMockups = useCallback(
    async (files: File[]) => {
      if (files.length === 0) return;

      const isBatch = files.length > 1;
      let accepted = files;
      if (accepted.length > MOCKUP_MAX_IMAGES) {
        toast.danger(`Maximum ${MOCKUP_MAX_IMAGES} images per upload reached`);
        accepted = accepted.slice(0, MOCKUP_MAX_IMAGES);
      }

      const invalid: Array<{ file: File; error: string }> = [];
      const valid: File[] = [];
      const errors = await Promise.all(accepted.map(validateMockupFile));
      accepted.forEach((file, index) => {
        const error = errors[index];
        if (error) invalid.push({ file, error });
        else valid.push(file);
      });

      if (!isBatch && invalid.length > 0) {
        toast.danger(invalid[0].error);
        return;
      }

      const pendingItems: SelectionItem[] = valid.map((file) => ({
        id: createUploadId(),
        title: file.name,
        thumbnail: URL.createObjectURL(file),
        source: 'upload',
        uploading: true,
      }));

      if (isBatch) {
        setSummaryFiles((prev) => [
          ...prev,
          ...pendingItems.map((item) => ({
            id: item.id,
            name: item.title,
            status: 'pending' as const,
          })),
          ...invalid.map(({ file, error }) => ({
            id: createUploadId(),
            name: file.name,
            status: 'error' as const,
            error,
          })),
        ]);
        setIsSummaryOpen(true);
      }

      if (pendingItems.length === 0) return;

      setUploadedMockups((prev) => [...pendingItems, ...prev]);
      const controller = abortControllerRef.current ?? new AbortController();
      abortControllerRef.current = controller;
      pendingCountRef.current += pendingItems.length;

      const finish = (count: number) => {
        pendingCountRef.current = Math.max(0, pendingCountRef.current - count);
        if (pendingCountRef.current === 0) abortControllerRef.current = null;
      };

      const uploadChunk = async (chunkFiles: File[]) => {
        const uploaded = await mutate({
          files: chunkFiles,
          variant: 'original',
          signal: controller.signal,
        });
        const mockups = await createMockupsFromUploads(uploaded, controller.signal);
        return uploaded.map((media, index) => ({ media, mockup: mockups[index] ?? null }));
      };

      if (!isBatch) {
        const [file] = valid;
        const [pending] = pendingItems;
        try {
          const [result] = await uploadChunk([file]);
          if (!result?.mockup) throw new Error('Mockup could not be created from the upload');
          resolveUploaded(pending, result.mockup, result.media.fileUrl);
        } catch (error) {
          if (isAbortError(error)) return;
          console.error('Failed to upload campaign mockup:', error);
          resolveFailed(pending);
          toast.danger('Upload failed. Please try again.', undefined, {
            label: 'Retry',
            onClick: () => void uploadMockups([file]),
          });
        } finally {
          finish(1);
        }
        return;
      }

      const chunks: Array<{ files: File[]; items: SelectionItem[] }> = [];
      for (let index = 0; index < valid.length; index += CAMPAIGN_MOCKUP_UPLOAD_BULK_LIMIT) {
        chunks.push({
          files: valid.slice(index, index + CAMPAIGN_MOCKUP_UPLOAD_BULK_LIMIT),
          items: pendingItems.slice(index, index + CAMPAIGN_MOCKUP_UPLOAD_BULK_LIMIT),
        });
      }

      await Promise.all(
        chunks.map(async (chunk) => {
          const ids = chunk.items.map((item) => item.id);
          markSummary(ids, 'uploading');
          try {
            const results = await uploadChunk(chunk.files);
            chunk.items.forEach((pending, index) => {
              const result = results[index];
              if (result?.mockup) {
                resolveUploaded(pending, result.mockup, result.media.fileUrl);
                markSummary([pending.id], 'success');
              } else {
                resolveFailed(pending);
                markSummary([pending.id], 'error');
              }
            });
          } catch (error) {
            if (isAbortError(error)) return;
            console.error('Failed to upload campaign mockups:', error);
            chunk.items.forEach(resolveFailed);
            markSummary(ids, 'error');
          } finally {
            finish(chunk.items.length);
          }
        }),
      );
    },
    [markSummary, mutate, resolveFailed, resolveUploaded],
  );

  const closeSummary = useCallback(() => {
    setIsSummaryOpen(false);
    setSummaryFiles([]);
  }, []);

  const isUploading = useMemo(
    () => uploadedMockups.some((item) => item.uploading),
    [uploadedMockups],
  );

  const summary = useMemo(() => {
    if (!isSummaryOpen || summaryFiles.length === 0) return null;
    const success = summaryFiles.filter((file) => file.status === 'success').length;
    const failed = summaryFiles.filter((file) => file.status === 'error').length;
    return { files: summaryFiles, success, failed };
  }, [isSummaryOpen, summaryFiles]);

  return {
    uploadedMockups,
    uploadMockups,
    isUploading,
    cancelUploads,
    summary,
    closeSummary,
    reset,
  };
}
