'use client';

import { useEffect, useState } from 'react';

import { distortDragState } from '@/lib/artwork/warpText/distort/distortDragState';
import { waveDragState } from '@/lib/artwork/warpText/wave/waveDragState';
import { wrapDragState } from '@/lib/artwork/warpText/wrap/wrapDragState';
import {
  layerGroupDragState,
  isAnyJustDragged,
} from '@/components/artwork/editor/layers/text/artworkTextWarpHelpers';
import { measuredSizeCache, warpBoundsCache } from '@/lib/artwork/textMeasurements';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';

/**
 * Reactive snapshot of the cached warp bounds + measured size for a layer.
 * The board item writes to module-level caches imperatively and guards React
 * state during a drag; consumers in a different Konva layer (the handles
 * overlay) can't inherit that state via props, so they poll the cache here.
 *
 * Also tracks `layerGroupDragState` so the handles overlay can hide knot
 * handles while the layer is being translated.
 *
 * During a knot/layer drag the sync is frozen (bounds don't change) and the
 * loop re-arms via setTimeout(~64ms) to avoid a rAF callback per frame.
 */
export function useReactiveWarpCache(layerId: string, defaultBounds: { x: number; y: number }) {
  const [bounds, setBounds] = useState(() => warpBoundsCache.get(layerId) ?? defaultBounds);
  const [size, setSize] = useState(() => measuredSizeCache.get(layerId) ?? null);
  const [layerDragging, setLayerDragging] = useState(() => layerGroupDragState.active);
  const defaultBoundsKey = `${defaultBounds.x}:${defaultBounds.y}`;

  useEffect(() => {
    const [dxStr, dyStr] = defaultBoundsKey.split(':');
    const dx = Number(dxStr);
    const dy = Number(dyStr);
    let lastBoundsKey = '';
    let lastSizeKey = '';
    let lastLayerDragging = layerGroupDragState.active;
    const sync = () => {
      const ld = layerGroupDragState.active;
      if (ld !== lastLayerDragging) {
        lastLayerDragging = ld;
        setLayerDragging(ld);
      }
      // Skip React setState (setBounds/setSize) while THIS layer's mesh handles
      // are being dragged — the capture-phase drag driver already updates node
      // positions imperatively + batchDraw, so a React commit here is redundant
      // and triggers ~27 commits/s of React reconcile work. Sibling layers
      // (different activeLayerId) are unaffected and keep syncing. The
      // layer-group drag (translating the whole layer) is left as a global
      // freeze — it has no per-layer id and bounds don't change under translate.
      if (isWarpDragActiveForLayer(layerId) || layerGroupDragState.active) return;
      if (isAnyJustDragged()) return;
      const b = warpBoundsCache.get(layerId) ?? { x: dx, y: dy };
      const s = measuredSizeCache.get(layerId) ?? null;
      const boundsKey = `${b.x}:${b.y}`;
      const sizeKey = s ? `${s.width}:${s.height}` : '';
      if (boundsKey !== lastBoundsKey) {
        lastBoundsKey = boundsKey;
        setBounds(b);
      }
      if (sizeKey !== lastSizeKey) {
        lastSizeKey = sizeKey;
        setSize(s);
      }
    };
    let timer: ReturnType<typeof setTimeout> | 0 = 0;
    const loop = () => {
      sync();
      const dragging = isWarpDragActiveForLayer(layerId) || layerGroupDragState.active;
      if (dragging) {
        // During a drag, bounds don't change — re-arm via setTimeout to avoid
        // a rAF callback per frame inflating the React commit budget.
        timer = setTimeout(loop, 64);
      } else {
        // Not dragging: sync once more to catch the final bounds, then stop.
        // The loop re-arms only if a drag starts again, detected via the
        // warp-drag-state subscribe below.
        timer = 0;
      }
    };
    // Initial sync immediately.
    sync();
    // Re-sync on ANY store write: a bounding-box resize updates the caches (and
    // the store) without touching the knot-drag `onDragEnd` transitions, so the
    // overlay's snapshot would otherwise go stale — knots/outline land at the
    // pre-resize frame until the layer is re-selected ("ấn đâu đó mới đúng").
    // The diff guards make this cheap — pan/zoom store writes change neither
    // cache, so no setState is issued.
    const unsubscribe = useArtworkEditorStore.subscribe(() => sync());
    // Only arm the loop if a drag is currently active; otherwise no loop is
    // needed — the hook re-runs when `layerId`/`defaultBoundsKey` change.
    const dragging = isWarpDragActiveForLayer(layerId) || layerGroupDragState.active;
    if (dragging) {
      timer = setTimeout(loop, 64);
    }
    // Subscribe to warp-drag-state transitions so we catch drag *end* and
    // sync the final bounds even when `layerId`/`defaultBoundsKey` didn't
    // change (the common case: same layer, drag starts then ends).
    const onDragEnd = () => {
      // Defer one tick so the drag-state flags have fully reset.
      timer = setTimeout(loop, 64);
    };
    distortDragState.onDragEnd = onDragEnd;
    waveDragState.onDragEnd = onDragEnd;
    wrapDragState.onDragEnd = onDragEnd;
    return () => {
      if (timer) clearTimeout(timer);
      unsubscribe();
      distortDragState.onDragEnd = null;
      waveDragState.onDragEnd = null;
      wrapDragState.onDragEnd = null;
    };
  }, [layerId, defaultBoundsKey]);

  return { bounds, size, layerDragging };
}

export function isAnyWarpDragActive(): boolean {
  return distortDragState.active || waveDragState.active || wrapDragState.active;
}

/** True while a mesh handle is being dragged for `layerId` specifically. Used
 *  to scope the reactive-cache rAF loop's setState suppression to the layer
 *  actually being dragged, so sibling layers keep syncing. */
export function isWarpDragActiveForLayer(layerId: string): boolean {
  return (
    (distortDragState.active && distortDragState.activeLayerId === layerId) ||
    (waveDragState.active && waveDragState.activeLayerId === layerId) ||
    (wrapDragState.active && wrapDragState.activeLayerId === layerId)
  );
}
