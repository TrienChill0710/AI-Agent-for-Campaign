'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from '@/components/system/Toast/Toast';
import { MAX_IMAGES, takeWithinLimit, validateImage } from '../engine/attachments';

export interface ImageAttachment {
  id: string;
  name: string;
  url?: string;
  status: 'uploading' | 'ready' | 'error';
  error?: string;
}

const UPLOAD_MS = [900, 1700] as const;
let seed = 0;

/** Image chips in the composer: validate, fake-upload, cap at 10. */
export function useImageAttachments(initial: ImageAttachment[] = []) {
  const [images, setImages] = useState(initial);
  const countRef = useRef(initial.length);
  const timers = useRef(new Set<number>());

  useEffect(() => {
    countRef.current = images.length;
  }, [images.length]);

  useEffect(() => {
    const pending = timers.current;
    return () => {
      for (const timer of pending) window.clearTimeout(timer);
    };
  }, []);

  const add = useCallback((files: File[]) => {
    if (files.length === 0) return;
    const { accepted, overflow } = takeWithinLimit(files, countRef.current);
    if (overflow > 0) {
      toast.warn(
        'Up to 10 images',
        `${overflow} image${overflow > 1 ? 's were' : ' was'} not added.`,
      );
    }
    if (accepted.length === 0) return;
    countRef.current += accepted.length;

    const added: ImageAttachment[] = accepted.map((file) => {
      const error = validateImage(file);
      return {
        id: `img-${Date.now().toString(36)}-${(seed++).toString(36)}`,
        name: file.name || 'pasted-image.png',
        url: error ? undefined : URL.createObjectURL(file),
        status: error ? 'error' : 'uploading',
        error: error ?? undefined,
      };
    });
    setImages((prev) => [...prev, ...added]);

    for (const item of added) {
      if (item.status !== 'uploading') continue;
      const ms = UPLOAD_MS[0] + Math.random() * (UPLOAD_MS[1] - UPLOAD_MS[0]);
      const timer = window.setTimeout(() => {
        timers.current.delete(timer);
        setImages((prev) =>
          prev.map((image) => (image.id === item.id ? { ...image, status: 'ready' } : image)),
        );
      }, ms);
      timers.current.add(timer);
    }
  }, []);

  const remove = useCallback((id: string) => {
    setImages((prev) => prev.filter((image) => image.id !== id));
  }, []);

  /** Empties the composer; object URLs stay alive for the sent message. */
  const clear = useCallback(() => setImages([]), []);

  return {
    images,
    add,
    remove,
    clear,
    isFull: images.length >= MAX_IMAGES,
    isUploading: images.some((image) => image.status === 'uploading'),
    ready: images.filter((image) => image.status === 'ready'),
  };
}
