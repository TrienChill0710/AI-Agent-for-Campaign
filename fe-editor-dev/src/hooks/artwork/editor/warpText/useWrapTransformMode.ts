'use client';

import { useCallback, useEffect, useRef } from 'react';
import type { ArtworkTextWrapWarpPayload } from '@makeit-pod/core/artwork/layers/text/warp/engine/types';
import {
  type ArtworkTextLayer,
  isArtworkTextLayer,
} from '@makeit-pod/core/artwork/layers/text/schema';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';

type UseWrapTransformModeArgs = {
  layoutId: string;
  layoutLayers: NonNullable<ArtworkLayoutItem['layers']> | undefined;
  /** Currently selected wrap layer (null when nothing selected or non-wrap). */
  wrapTextLayer: ArtworkTextLayer | null;
};

export type WrapTransformMode = ReturnType<typeof useWrapTransformMode>;

export function useWrapTransformMode({
  layoutId,
  layoutLayers,
  wrapTextLayer,
}: UseWrapTransformModeArgs) {
  const transformExitRef = useRef<{
    layerId: string;
    layoutId: string;
    payload: ArtworkTextWrapWarpPayload;
  } | null>(null);

  const setWrapMode = useCallback(
    (mode: 'normal' | 'transform', payloadOverride?: ArtworkTextWrapWarpPayload) => {
      const layer = wrapTextLayer;
      if (!layer) return;
      const store = useArtworkEditorStore.getState();
      const payload = payloadOverride ?? (layer.warp.payload as ArtworkTextWrapWarpPayload);
      store.updateTextWarp(layoutId, layer.id, {
        type: 'wrap',
        payload: { ...payload, mode },
      });
      store.commitCanvas();
    },
    [layoutId, wrapTextLayer],
  );

  const exitTransformForLayer = useCallback(
    (layerId: string, payload: ArtworkTextWrapWarpPayload) => {
      const store = useArtworkEditorStore.getState();
      store.updateTextWarp(layoutId, layerId, {
        type: 'wrap',
        payload: { ...payload, mode: 'normal' },
      });
      store.commitCanvas();
      transformExitRef.current = null;
    },
    [layoutId],
  );

  // US-07D AC2: Auto-save + exit Adjust Handle Mode when the wrap layer loses
  // selection (click outside, panel X, or picking another layer).
  useEffect(() => {
    const layer = wrapTextLayer;
    const payload = layer?.warp.payload as ArtworkTextWrapWarpPayload | undefined;
    if (layer && payload?.mode === 'transform') {
      transformExitRef.current = { layerId: layer.id, layoutId, payload };
      return;
    }
    const pending = transformExitRef.current;
    if (!pending) return;
    transformExitRef.current = null;
    if (layer && layer.id === pending.layerId) return;
    const store = useArtworkEditorStore.getState();
    store.updateTextWarp(pending.layoutId, pending.layerId, {
      type: 'wrap',
      payload: { ...pending.payload, mode: 'normal' },
    });
    store.commitCanvas();
  }, [layoutId, wrapTextLayer]);

  // US-07D EC-07: double-click while in Adjust Handle Mode → auto-save the
  // current outline, exit transform mode, then enter Typing Mode.
  const exitTransformBeforeEdit = useCallback(
    (id: string) => {
      const layer = layoutLayers?.find((l) => isArtworkTextLayer(l) && l.id === id) as
        | ArtworkTextLayer
        | undefined;
      const payload = layer?.warp.payload as ArtworkTextWrapWarpPayload | undefined;
      if (layer && layer.warp.type === 'wrap' && payload?.mode === 'transform') {
        exitTransformForLayer(id, payload);
      }
    },
    [layoutLayers, exitTransformForLayer],
  );

  return {
    setWrapMode,
    exitTransformBeforeEdit,
    transformExitRef,
  };
}
