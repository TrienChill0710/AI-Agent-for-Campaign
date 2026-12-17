'use client';

import { useCallback, useSyncExternalStore } from 'react';
import { getLayerAspectLock, subscribeLayerAspectLocks } from '@/lib/artwork/layerAspectLock';

export function useLayerAspectLock(layerId: string | null): number | null {
  const getSnapshot = useCallback(() => (layerId ? getLayerAspectLock(layerId) : null), [layerId]);
  const getServerSnapshot = useCallback(() => null, []);

  return useSyncExternalStore(subscribeLayerAspectLocks, getSnapshot, getServerSnapshot);
}
