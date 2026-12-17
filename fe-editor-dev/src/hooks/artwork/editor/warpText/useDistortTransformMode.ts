'use client';

import { useCallback, useEffect, useRef } from 'react';
import type { ArtworkTextDistortWarpPayload } from '@makeit-pod/core/artwork/layers/text/warp/engine/types';
import {
  type ArtworkTextLayer,
  isArtworkTextLayer,
} from '@makeit-pod/core/artwork/layers/text/schema';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';

type UseDistortTransformModeArgs = {
  layoutId: string;
  layoutLayers: NonNullable<ArtworkLayoutItem['layers']> | undefined;
  /** Currently selected distort layer (null when nothing selected or non-distort). */
  distortTextLayer: ArtworkTextLayer | null;
};

export type DistortTransformMode = ReturnType<typeof useDistortTransformMode>;

export function useDistortTransformMode({
  layoutId,
  layoutLayers,
  distortTextLayer,
}: UseDistortTransformModeArgs) {
  const transformExitRef = useRef<{
    layerId: string;
    /** The layout id at the time the layer entered transform mode.
     *  Must be captured here because `layoutId` falls back to '__empty__' after
     *  the layer is deselected, which would silently fail the store write. */
    layoutId: string;
    payload: ArtworkTextDistortWarpPayload;
  } | null>(null);

  const setDistortMode = useCallback(
    (mode: 'normal' | 'transform', payloadOverride?: ArtworkTextDistortWarpPayload) => {
      const layer = distortTextLayer;
      if (!layer) return;
      const store = useArtworkEditorStore.getState();
      const payload = payloadOverride ?? (layer.warp.payload as ArtworkTextDistortWarpPayload);
      store.updateTextWarp(layoutId, layer.id, {
        type: 'distort',
        payload: { ...payload, mode },
      });
      store.commitCanvas();
    },
    [layoutId, distortTextLayer],
  );

  const exitTransformForLayer = useCallback(
    (layerId: string, payload: ArtworkTextDistortWarpPayload) => {
      const store = useArtworkEditorStore.getState();
      store.updateTextWarp(layoutId, layerId, {
        type: 'distort',
        payload: { ...payload, mode: 'normal' },
      });
      store.commitCanvas();
      transformExitRef.current = null;
    },
    [layoutId],
  );

  // US-07B AC6: Auto-save + exit Adjust Handle Mode when the distort layer
  // loses selection (click outside, panel X, or picking another layer).
  useEffect(() => {
    const layer = distortTextLayer;
    const payload = layer?.warp.payload as ArtworkTextDistortWarpPayload | undefined;
    if (layer && payload?.mode === 'transform') {
      transformExitRef.current = { layerId: layer.id, layoutId, payload };
      return;
    }
    const pending = transformExitRef.current;
    if (!pending) return;
    transformExitRef.current = null;
    // Only auto-save+exit when the pending layer is no longer the selected layer
    // (deselected, panel closed, or another layer picked). If the SAME layer just
    // left transform via an explicit edit (preset pick / Reset), that edit already
    // wrote the correct payload — re-applying the stale pending.payload here would
    // clobber it and force the user to click twice (US-07B two-click bug).
    if (layer && layer.id === pending.layerId) return;
    const store = useArtworkEditorStore.getState();
    store.updateTextWarp(pending.layoutId, pending.layerId, {
      type: 'distort',
      payload: { ...pending.payload, mode: 'normal' },
    });
    store.commitCanvas();
  }, [layoutId, distortTextLayer]);

  // US-07B EC-05: double-click while in Adjust Handle Mode → auto-save the
  // current warp, exit transform mode, then enter Typing Mode.
  const exitTransformBeforeEdit = useCallback(
    (id: string) => {
      const layer = layoutLayers?.find((l) => isArtworkTextLayer(l) && l.id === id) as
        | ArtworkTextLayer
        | undefined;
      const payload = layer?.warp.payload as ArtworkTextDistortWarpPayload | undefined;
      if (layer && layer.warp.type === 'distort' && payload?.mode === 'transform') {
        exitTransformForLayer(id, payload);
      }
    },
    [layoutLayers, exitTransformForLayer],
  );

  return {
    setDistortMode,
    exitTransformBeforeEdit,
    transformExitRef,
  };
}
