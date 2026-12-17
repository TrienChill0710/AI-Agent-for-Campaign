'use client';

import { useCallback, useState } from 'react';
import { create } from 'zustand';
import { loadImageSize } from '@/lib/artwork/imageCache';
import { uploadFile } from '@/lib/services/upload.service';
import {
  acceptFor,
  uploadRejectionMessage,
  validateUploadFile,
} from '@/utils/uploadValidation.util';
import type { MoonphaseImage } from '../../data/schema';

const MB = 1024 * 1024;
const MOON_UPLOAD = { extensions: ['png', 'jpg', 'jpeg', 'webp', 'svg'], maxSize: 10 * MB };
const TOO_MANY_MESSAGE = 'A moonphase style holds 8 photos';

export const MOONPHASE_UPLOAD_ACCEPT = acceptFor('image', MOON_UPLOAD);

export interface FailedUpload {
  id: string;
  name: string;
  reason: string;
}

interface FailedUploadsState {
  failed: FailedUpload[];
  add: (items: FailedUpload[]) => void;
  clear: () => void;
}

export const useMoonphaseFailedUploads = create<FailedUploadsState>((set) => ({
  failed: [],
  add: (items) => set(({ failed }) => ({ failed: [...failed, ...items] })),
  clear: () => set({ failed: [] }),
}));

let failedSeq = 0;
const failure = (name: string, reason: string): FailedUpload => {
  failedSeq += 1;
  return { id: `failed-${failedSeq}`, name, reason };
};

const errorMessage = (error: unknown) =>
  error instanceof Error && error.message ? error.message : 'Upload failed. Please try again.';

export function useMoonphaseUploads() {
  const addFailed = useMoonphaseFailedUploads((state) => state.add);
  const [isUploading, setUploading] = useState(false);

  const uploadPhotos = useCallback(
    async (files: File[], room: number): Promise<MoonphaseImage[]> => {
      const kept = files.slice(0, Math.max(0, room));
      const failed = files.slice(kept.length).map((file) => failure(file.name, TOO_MANY_MESSAGE));
      setUploading(true);
      try {
        const results = await Promise.all(
          kept.map(async (file): Promise<MoonphaseImage | null> => {
            const rejection = await validateUploadFile('image', file, MOON_UPLOAD);
            if (rejection) {
              failed.push(
                failure(file.name, uploadRejectionMessage('image', rejection, MOON_UPLOAD)),
              );
              return null;
            }
            try {
              const { fileUrl } = await uploadFile('image', file, { variant: 'thumbnail' });
              const size = await loadImageSize(fileUrl).catch(() => null);
              return {
                src: fileUrl,
                name: file.name,
                ...(size?.width && size.height ? { width: size.width, height: size.height } : {}),
              };
            } catch (error) {
              failed.push(failure(file.name, errorMessage(error)));
              return null;
            }
          }),
        );
        if (failed.length) addFailed(failed);
        return results.filter((image): image is MoonphaseImage => image !== null);
      } finally {
        setUploading(false);
      }
    },
    [addFailed],
  );

  return { isUploading, uploadPhotos };
}
