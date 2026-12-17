'use client';

import { useCallback, useSyncExternalStore } from 'react';
import type { TextResizeEdit } from '@makeit-pod/core/artwork/layers/text/commands';
import {
  getTextDragPreview,
  subscribeTextDragPreview,
} from '@/lib/artwork/warpText/textDragPreview';

/** The uncommitted edit of a warped text's handle drag on `layerId` (`textDragPreview`). */
export function useTextDragPreview(layerId: string, enabled: boolean): TextResizeEdit | null {
  const subscribe = useCallback(
    (listener: () => void) =>
      enabled ? subscribeTextDragPreview(layerId, listener) : () => undefined,
    [enabled, layerId],
  );
  const getSnapshot = useCallback(
    () => (enabled ? getTextDragPreview(layerId) : null),
    [enabled, layerId],
  );
  const getServerSnapshot = useCallback(() => null, []);

  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
