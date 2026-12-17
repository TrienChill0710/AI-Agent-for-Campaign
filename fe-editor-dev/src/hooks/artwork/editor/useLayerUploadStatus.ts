'use client';

import { useSyncExternalStore } from 'react';

/**
 * Trạng thái "layer đang upload" chia sẻ giữa toolbar (nơi khởi động upload)
 * và canvas item (nơi hiển thị skeleton) — tránh mutate config layer tạm thời.
 * Đếm số upload đang chạy để upload chồng nhau không tắt skeleton sớm.
 */
const uploadCounts = new Map<string, number>();
const listeners = new Set<() => void>();

function emit(): void {
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function markLayerUploading(layerId: string): void {
  const count = uploadCounts.get(layerId) ?? 0;
  uploadCounts.set(layerId, count + 1);
  if (count === 0) emit();
}

export function clearLayerUploading(layerId: string): void {
  const count = uploadCounts.get(layerId);
  if (!count) return;
  if (count > 1) {
    uploadCounts.set(layerId, count - 1);
    return;
  }
  uploadCounts.delete(layerId);
  emit();
}

export function isLayerUploading(layerId: string): boolean {
  return uploadCounts.has(layerId);
}

export function useIsLayerUploading(layerId: string): boolean {
  return useSyncExternalStore(
    subscribe,
    () => uploadCounts.has(layerId),
    () => false,
  );
}
