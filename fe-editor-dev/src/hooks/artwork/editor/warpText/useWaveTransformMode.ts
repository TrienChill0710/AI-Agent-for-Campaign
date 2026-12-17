'use client';

import { useCallback, useEffect, useRef } from 'react';
import type { ArtworkTextWaveWarpPayload } from '@makeit-pod/core/artwork/layers/text/warp/engine/types';
import {
  type ArtworkTextLayer,
  isArtworkTextLayer,
} from '@makeit-pod/core/artwork/layers/text/schema';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';

type UseWaveTransformModeArgs = {
  layoutId: string;
  layoutLayers: NonNullable<ArtworkLayoutItem['layers']> | undefined;
  /** Currently selected wave layer (null when nothing selected or non-wave). */
  waveTextLayer: ArtworkTextLayer | null;
};

export type WaveTransformMode = ReturnType<typeof useWaveTransformMode>;

export function useWaveTransformMode({
  layoutId,
  layoutLayers,
  waveTextLayer,
}: UseWaveTransformModeArgs) {
  const transformExitRef = useRef<{
    layerId: string;
    layoutId: string;
    payload: ArtworkTextWaveWarpPayload;
  } | null>(null);

  const setWaveMode = useCallback(
    (mode: 'normal' | 'transform', payloadOverride?: ArtworkTextWaveWarpPayload) => {
      const layer = waveTextLayer;
      if (!layer) return;
      const store = useArtworkEditorStore.getState();
      const payload = payloadOverride ?? (layer.warp.payload as ArtworkTextWaveWarpPayload);
      store.updateTextWarp(layoutId, layer.id, {
        type: 'wave',
        payload: { ...payload, mode },
      });
      store.commitCanvas();
    },
    [layoutId, waveTextLayer],
  );

  const exitTransformForLayer = useCallback(
    (layerId: string, payload: ArtworkTextWaveWarpPayload) => {
      const store = useArtworkEditorStore.getState();
      store.updateTextWarp(layoutId, layerId, {
        type: 'wave',
        payload: { ...payload, mode: 'normal' },
      });
      store.commitCanvas();
      transformExitRef.current = null;
    },
    [layoutId],
  );

  // US-07C AC6: Auto-save + exit Adjust Handle Mode when the wave layer loses
  // selection (click outside, panel X, or picking another layer).
  useEffect(() => {
    const layer = waveTextLayer;
    const payload = layer?.warp.payload as ArtworkTextWaveWarpPayload | undefined;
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
    // clobber it and force the user to click the preset twice (US-07C two-click bug).
    if (layer && layer.id === pending.layerId) return;
    const store = useArtworkEditorStore.getState();
    store.updateTextWarp(pending.layoutId, pending.layerId, {
      type: 'wave',
      payload: { ...pending.payload, mode: 'normal' },
    });
    store.commitCanvas();
  }, [layoutId, waveTextLayer]);

  // US-07C EC-07: double-click while in Adjust Handle Mode → auto-save the current
  // curve, exit transform mode, then enter Typing Mode.
  const exitTransformBeforeEdit = useCallback(
    (id: string) => {
      const layer = layoutLayers?.find((l) => isArtworkTextLayer(l) && l.id === id) as
        | ArtworkTextLayer
        | undefined;
      const payload = layer?.warp.payload as ArtworkTextWaveWarpPayload | undefined;
      if (layer && layer.warp.type === 'wave' && payload?.mode === 'transform') {
        exitTransformForLayer(id, payload);
      }
    },
    [layoutLayers, exitTransformForLayer],
  );

  return {
    setWaveMode,
    exitTransformBeforeEdit,
    transformExitRef,
  };
}
