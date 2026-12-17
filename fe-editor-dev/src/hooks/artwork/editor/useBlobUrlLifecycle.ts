'use client';

import { useCallback, useRef } from 'react';

export function useBlobUrlLifecycle() {
  // Track các URL do hook này tạo — để revoke chủ động phần src cũ khi replace.
  const blobUrlsRef = useRef<Set<string>>(new Set());

  const createObjectUrl = useCallback((file: File): string => {
    const url = URL.createObjectURL(file);
    blobUrlsRef.current.add(url);
    return url;
  }, []);

  const revokeObjectUrl = useCallback((url: string | undefined) => {
    if (url?.startsWith('blob:') && blobUrlsRef.current.has(url)) {
      URL.revokeObjectURL(url);
      blobUrlsRef.current.delete(url);
    }
  }, []);

  return { blobUrlsRef, createObjectUrl, revokeObjectUrl };
}
