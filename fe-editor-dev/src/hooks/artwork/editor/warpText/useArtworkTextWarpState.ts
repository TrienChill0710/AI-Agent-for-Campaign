'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { ArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/schema';
import { getArtworkLayerKey, useArtworkEditorStore } from '@/stores/artworkEditorStore';
import type { ArtworkTextWarpMeta } from '@/components/artwork/editor/layers/textRender/ArtworkTextRenderNode';
import { getRotateCcwKonvaIcon, loadRotateCcwKonvaIcon } from '@/lib/editor/loadRotateCcwKonvaIcon';
import { plainTextLayoutSignature } from '@makeit-pod/core/artwork/layers/text/textLayoutMode';
import {
  WARP_BOUNDS_DEFAULT,
  computeWarpBoundsShift,
  computeMeasuredSizeShift,
  isAnyDragActive,
  isAnyJustDragged,
  layerGroupDragState,
  resetJustDragged,
  resolveLayerPosition,
} from '@/components/artwork/editor/layers/text/artworkTextWarpHelpers';
import { measuredSizeCache, warpBoundsCache } from '@/lib/artwork/textMeasurements';

type Params = {
  layoutId: string;
  layer: ArtworkTextLayer;
};

export function useArtworkTextWarpState({ layoutId, layer }: Params) {
  const layerId = getArtworkLayerKey(layer);
  const [rotateIcon, setRotateIcon] = useState<HTMLImageElement | null>(() =>
    getRotateCcwKonvaIcon(),
  );
  const [measuredSize, setMeasuredSize] = useState(() => {
    const cached = measuredSizeCache.get(layerId);
    if (cached) return cached;
    return { width: Math.max(1, layer.width), height: Math.max(1, layer.height) };
  });
  const measuredSizeRef = useRef(measuredSize);
  measuredSizeRef.current = measuredSize;
  const [measuredSignature, setMeasuredSignature] = useState<string | null>(null);
  // The warp the measured size was taken with. A knot drag's commit stores a new warp (and
  // its size) before the render node measures it, so until then the measure is stale.
  const [measuredWarp, setMeasuredWarp] = useState<ArtworkTextLayer['warp'] | null>(null);
  const [renderNonce, setRenderNonce] = useState(0);
  const bumpRender = useCallback(() => setRenderNonce((value) => value + 1), []);

  const [textArcSpan, setTextArcSpan] = useState(0);
  const [naturalArcSpan, setNaturalArcSpan] = useState(0);
  const [arcMidOffset, setArcMidOffset] = useState(0);
  const [warpBounds, setWarpBounds] = useState<{ x: number; y: number }>(
    () => warpBoundsCache.get(layerId) ?? WARP_BOUNDS_DEFAULT(layer),
  );
  const warpBoundsRef = useRef(warpBounds);
  warpBoundsRef.current = warpBounds;
  const setWarpBoundsAndCache = useCallback(
    (next: { x: number; y: number }) => {
      warpBoundsCache.set(layerId, next);
      warpBoundsRef.current = next;
      setWarpBounds(next);
    },
    [layerId],
  );

  const setMeasuredSizeAndCache = useCallback(
    (next: { width: number; height: number }) => {
      measuredSizeCache.set(layerId, next);
      setMeasuredSize(next);
    },
    [layerId],
  );

  useEffect(() => {
    const icon = loadRotateCcwKonvaIcon(() => {
      setRotateIcon(getRotateCcwKonvaIcon());
    });
    if (icon) setRotateIcon(icon);
  }, []);

  const handleWarpMeta = useCallback(
    (meta: ArtworkTextWarpMeta) => {
      // Skip while the layer group is being dragged (translation doesn't
      // change the warp mesh) and skip circle-arc meta during a knot drag.
      if (layerGroupDragState.active) return;
      const anyDragActive = isAnyDragActive();
      if (!anyDragActive) {
        setTextArcSpan(meta.textArcSpan);
        setNaturalArcSpan(meta.naturalArcSpan);
        setArcMidOffset(meta.arcMidOffset);
      }
      const isFlippedOrRotated =
        layer.transform.flipX || layer.transform.flipY || (layer.rotation ?? 0) !== 0;
      const justDragged = isAnyJustDragged();
      const needsFreeze = isFlippedOrRotated && anyDragActive;
      if (needsFreeze) return;
      const nextBounds = { x: meta.boundsX ?? 0, y: meta.boundsY ?? 0 };
      if (anyDragActive && !isFlippedOrRotated) {
        // Knot drag: update the cache/ref only (the fast path reads them
        // directly). Defer setWarpBounds to dragEnd — the render node fires
        // onWarpMeta again after the store commit, which flushes warpBounds.
        warpBoundsCache.set(layerId, nextBounds);
        warpBoundsRef.current = nextBounds;
        return;
      }
      if (isFlippedOrRotated && justDragged) {
        const deltaX = nextBounds.x - warpBoundsRef.current.x;
        const deltaY = nextBounds.y - warpBoundsRef.current.y;
        if (Math.abs(deltaX) > 0.001 || Math.abs(deltaY) > 0.001) {
          const shift = computeWarpBoundsShift(deltaX, deltaY, layer);
          if (shift) {
            const store = useArtworkEditorStore.getState();
            const pos = resolveLayerPosition(store, layoutId, layerId, layer);
            store.moveLayer(layoutId, layerId, pos.x - shift.shiftX, pos.y - shift.shiftY);
          }
          warpBoundsRef.current = nextBounds;
        }
      }
      setWarpBoundsAndCache(nextBounds);
    },
    [layer, layerId, layoutId, setWarpBoundsAndCache],
  );

  const handleDragFrame = useCallback(
    (payload: {
      meta: ArtworkTextWarpMeta;
      metrics: { contentWidth: number; contentHeight: number };
    }) => {
      // Skip during a layer-group drag (translation doesn't change the mesh).
      if (layerGroupDragState.active) return;
      const nextBounds = { x: payload.meta.boundsX ?? 0, y: payload.meta.boundsY ?? 0 };
      const nextSize = {
        width: Math.max(1, payload.metrics.contentWidth),
        height: Math.max(1, payload.metrics.contentHeight),
      };
      if (isAnyDragActive()) {
        warpBoundsCache.set(layerId, nextBounds);
        warpBoundsRef.current = nextBounds;
        measuredSizeCache.set(layerId, nextSize);
        measuredSizeRef.current = nextSize;
        return;
      }
      warpBoundsCache.set(layerId, nextBounds);
      warpBoundsRef.current = nextBounds;
      setWarpBounds(nextBounds);
      setMeasuredSizeAndCache({
        width: Math.max(1, payload.metrics.contentWidth),
        height: Math.max(1, payload.metrics.contentHeight),
      });
      setMeasuredWarp(layer.warp);
    },
    [layer.warp, layerId, setMeasuredSizeAndCache],
  );

  const handleMeasure = useCallback(
    (next: { contentWidth: number; contentHeight: number }) => {
      if (isAnyDragActive() || layerGroupDragState.active) return;
      const isFlippedOrRotated =
        layer.transform.flipX || layer.transform.flipY || (layer.rotation ?? 0) !== 0;
      const newWidth = Math.max(1, next.contentWidth);
      const newHeight = Math.max(1, next.contentHeight);
      if (isFlippedOrRotated && isAnyJustDragged()) {
        const deltaW = newWidth - measuredSizeRef.current.width;
        const deltaH = newHeight - measuredSizeRef.current.height;
        resetJustDragged();
        const shift = computeMeasuredSizeShift(deltaW, deltaH, layer);
        if (shift) {
          const store = useArtworkEditorStore.getState();
          const pos = resolveLayerPosition(store, layoutId, layerId, layer);
          store.moveLayer(layoutId, layerId, pos.x - shift.shiftX, pos.y - shift.shiftY);
        }
      }
      setMeasuredSignature(layer.warp.type === 'none' ? plainTextLayoutSignature(layer) : null);
      setMeasuredSizeAndCache({ width: newWidth, height: newHeight });
      // After the size: the sync must never see this warp paired with the previous warp's
      // size, and in the editor the first of these sets was seen to render on its own.
      setMeasuredWarp(layer.warp);
    },
    [layer, layerId, layoutId, setMeasuredSizeAndCache],
  );

  return {
    layerId,
    rotateIcon,
    measuredSize,
    measuredSignature,
    measuredWarp,
    measuredSizeRef,
    renderNonce,
    warpBounds,
    warpBoundsRef,
    textArcSpan,
    naturalArcSpan,
    arcMidOffset,
    setWarpBoundsAndCache,
    setMeasuredSizeAndCache,
    bumpRender,
    handleWarpMeta,
    handleDragFrame,
    handleMeasure,
  };
}
