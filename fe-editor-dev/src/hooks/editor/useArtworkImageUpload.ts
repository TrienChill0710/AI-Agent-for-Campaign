'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { RASTER_EXTENSIONS } from '@/constants/upload.constant';
import { uploadFiles } from '@/lib/services/upload.service';
import { screenFilesForKind, uploadRejectionMessage } from '@/utils/uploadValidation.util';
import { useMockupEditorStore, usePrintAreas } from '@/stores/mockup';

export interface UploadedArtwork {
  id: string;
  name: string;
  preview: string;
  width?: number;
  height?: number;
  selected?: boolean;
}

const loadImageSizeFromUrl = (src: string): Promise<{ width: number; height: number } | null> =>
  new Promise((resolve) => {
    const img = new window.Image();
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = () => resolve(null);
    img.src = src;
  });

const loadRemoteImageSize = (src: string) => loadImageSizeFromUrl(src);

const loadFileImageSize = (
  file: File,
  tracker: Set<string>,
): Promise<{ width: number; height: number } | null> =>
  new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    tracker.add(objectUrl);
    loadImageSizeFromUrl(objectUrl).then((result) => {
      tracker.delete(objectUrl);
      URL.revokeObjectURL(objectUrl);
      resolve(result);
    });
  });

/** Read a file's intrinsic dimensions locally without uploading it. */
export const readLocalImageSize = (file: File): Promise<{ width: number; height: number } | null> =>
  new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    loadImageSizeFromUrl(objectUrl).then((result) => {
      URL.revokeObjectURL(objectUrl);
      resolve(result);
    });
  });

const ARTWORK_IMAGE = { extensions: RASTER_EXTENSIONS };

/** Filter out unsupported/oversized files, toasting for each rejection. */
export async function validateArtworkFiles(files: File[]): Promise<File[]> {
  const { valid, rejected } = await screenFilesForKind('image', files, ARTWORK_IMAGE);
  for (const { file, reason } of rejected) {
    toast.error(`${file.name}: ${uploadRejectionMessage('image', reason, ARTWORK_IMAGE)}`);
  }
  return valid;
}

/** Warm the browser cache for an image URL so it renders without a loading gap. */
export const preloadImage = (src: string): Promise<void> =>
  new Promise((resolve) => {
    const img = new window.Image();
    img.onload = () => resolve();
    img.onerror = () => resolve();
    img.src = src;
  });

export const useArtworkImageUpload = () => {
  const [isUploading, setIsUploading] = useState(false);
  const selectedPrintAreaId = useMockupEditorStore((s) => s.selectedPrintAreaId);
  const printAreas = usePrintAreas();
  const pendingObjectUrlsRef = useRef<Set<string>>(new Set());

  // Revoke any object URLs that were never resolved (e.g. unmount mid-load).
  useEffect(() => {
    return () => {
      for (const url of pendingObjectUrlsRef.current) {
        URL.revokeObjectURL(url);
      }
      pendingObjectUrlsRef.current.clear();
    };
  }, []);

  const selectedPrintArea = useMemo(
    () => printAreas.find((pa) => pa.id === selectedPrintAreaId) ?? null,
    [printAreas, selectedPrintAreaId],
  );

  const runQualityCheck = useCallback(
    async (artwork: UploadedArtwork) => {
      if (!selectedPrintArea) return;

      const imageSize =
        artwork.width && artwork.height
          ? { width: artwork.width, height: artwork.height }
          : await loadRemoteImageSize(artwork.preview);
      if (!imageSize) return;

      const paWidth = Math.abs(selectedPrintArea.width * (selectedPrintArea.scaleX ?? 1));
      const paHeight = Math.abs(selectedPrintArea.height * (selectedPrintArea.scaleY ?? 1));
      if (paWidth <= 0 || paHeight <= 0 || imageSize.width <= 0 || imageSize.height <= 0) return;

      const scaleRatio = Math.max(paWidth / imageSize.width, paHeight / imageSize.height);

      if (scaleRatio > 2.0) {
        toast.error(
          `Image resolution too low for this print area. Recommended: at least ${Math.ceil(paWidth)}×${Math.ceil(paHeight)}px`,
          { duration: 5000 },
        );
        return;
      }

      if (scaleRatio > 1.0) {
        toast.warning('Image may lose quality when scaled to fit print area', { duration: 5000 });
      }
    },
    [selectedPrintArea],
  );

  const uploadArtworkFiles = useCallback(async (files: File[]) => {
    const validFiles = await validateArtworkFiles(files);
    if (validFiles.length === 0) return [];

    const uploadedFileSizes = await Promise.all(
      validFiles.map((file) => loadFileImageSize(file, pendingObjectUrlsRef.current)),
    );

    setIsUploading(true);
    try {
      const uploadedFiles = await uploadFiles('image', validFiles, { variant: 'original' });

      const newArtworks: UploadedArtwork[] = uploadedFiles.map((uploadedFile, index) => ({
        id: String(uploadedFile.mediaId),
        name: uploadedFile.fileName || validFiles[index]?.name || `Artwork ${index + 1}`,
        preview: uploadedFile.fileUrl,
        width: uploadedFileSizes[index]?.width,
        height: uploadedFileSizes[index]?.height,
        selected: false,
      }));

      if (newArtworks.length === 0) {
        throw new Error('No uploaded files returned');
      }

      return newArtworks;
    } catch {
      toast.error('Upload failed. Please try again.');
      return [];
    } finally {
      setIsUploading(false);
    }
  }, []);

  return {
    isUploading,
    uploadArtworkFiles,
    runQualityCheck,
  };
};
