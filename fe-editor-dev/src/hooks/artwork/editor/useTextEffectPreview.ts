'use client';

import { useCallback, useSyncExternalStore } from 'react';
import {
  getTextEffectPreview,
  getTextEffectPreviewVersion,
  subscribeAnyTextEffectPreview,
  subscribeTextEffectPreview,
  type ArtworkTextEffectPreview,
} from '@/lib/artwork/textEffectPreview';

export function useTextEffectPreview(
  layerId: string,
  enabled: boolean,
): ArtworkTextEffectPreview | null {
  const subscribe = useCallback(
    (listener: () => void) =>
      enabled ? subscribeTextEffectPreview(layerId, listener) : () => undefined,
    [enabled, layerId],
  );
  const getSnapshot = useCallback(
    () => (enabled ? getTextEffectPreview(layerId) : null),
    [enabled, layerId],
  );
  const getServerSnapshot = useCallback(() => null, []);

  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

const getServerVersion = () => 0;

export function useTextEffectPreviewVersion(): number {
  return useSyncExternalStore(
    subscribeAnyTextEffectPreview,
    getTextEffectPreviewVersion,
    getServerVersion,
  );
}
