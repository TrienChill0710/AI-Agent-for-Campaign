'use client';

import type React from 'react';
import { useCallback, useEffect, useRef, useState } from 'react';
import toast from '@/components/system/Toast/Toast';
import { useArtworkRouteId } from '@/hooks/artwork/editor/useArtworkRouteId';
import { ensureCssFontFace } from '@/lib/artwork/textEngine/fonts/fontLoader';
import {
  fontBackend,
  registerUploadedFonts,
  type UserFont,
  validateFontFile,
} from '@/lib/artwork/textEngine/fonts/providers/fontBackend';

const UPLOAD_FAILED_MESSAGE = 'Failed to upload font. Try again.';

type UploadedFontsHandler = (fonts: UserFont[]) => void;

export function useFontUpload(
  onUploaded: UploadedFontsHandler,
  { applyToSelectionAtPick = false }: { applyToSelectionAtPick?: boolean } = {},
) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const isUploadingRef = useRef(false);
  const isMountedRef = useRef(false);
  const onUploadedRef = useRef(onUploaded);
  const artworkId = useArtworkRouteId();

  useEffect(() => {
    onUploadedRef.current = onUploaded;
  }, [onUploaded]);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const openFilePicker = useCallback(() => {
    if (!artworkId) {
      toast.danger('Save the artwork before uploading a font.');
      return;
    }
    inputRef.current?.click();
  }, [artworkId]);

  const handleFileChange = useCallback(
    async (event: React.ChangeEvent<HTMLInputElement>) => {
      const files = Array.from(event.target.files ?? []);
      event.target.value = '';
      if (!artworkId || files.length === 0 || isUploadingRef.current) return;

      const handlerAtPick = applyToSelectionAtPick ? onUploadedRef.current : null;
      const canNotify = () => handlerAtPick !== null || isMountedRef.current;

      isUploadingRef.current = true;
      setIsUploading(true);
      try {
        const rejected = new Map<string, string[]>();
        const messages = await Promise.all(files.map(validateFontFile));
        const validFiles = files.filter((file, index) => {
          const message = messages[index];
          if (message) rejected.set(message, [...(rejected.get(message) ?? []), file.name]);
          return !message;
        });
        for (const [message, names] of rejected) toast.danger(message, names.join(', '));
        if (validFiles.length === 0) return;

        const { uploaded, failed } = await fontBackend.uploadFonts(artworkId, validFiles);
        if (failed.length > 0) {
          toast.danger(UPLOAD_FAILED_MESSAGE, failed.map((file) => file.name).join(', '));
        }
        if (uploaded.length === 0) return;
        const duplicates = uploaded.filter(({ duplicate }) => duplicate);
        if (duplicates.length > 0) {
          const names = duplicates.flatMap(({ fileName }) => fileName ?? []).join(', ');
          toast.warn('This font already exists.', validFiles.length > 1 ? names : undefined);
        }
        const fonts = uploaded.map(({ font }) => font);
        if (!registerUploadedFonts(artworkId, fonts) || !canNotify()) return;
        await ensureCssFontFace(fonts[0].family, fonts[0].weights[0] ?? 400).catch(() => {});
        if (canNotify()) (handlerAtPick ?? onUploadedRef.current)(fonts);
      } catch {
        toast.danger(UPLOAD_FAILED_MESSAGE);
      } finally {
        isUploadingRef.current = false;
        setIsUploading(false);
      }
    },
    [artworkId, applyToSelectionAtPick],
  );

  return { isUploading, inputRef, openFilePicker, handleFileChange };
}
