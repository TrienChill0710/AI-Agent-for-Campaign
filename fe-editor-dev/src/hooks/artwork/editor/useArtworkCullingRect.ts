'use client';

import { useEffect, useState } from 'react';

import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import type { ViewportSize } from '@/hooks/artwork/editor/useArtworkCanvasStage';
import type { ViewportRect } from '@/components/artwork/editor/canvas/artworkCanvasStageHelpers';

// Quantize camera coords to a 64px grid so panning inside the same cell does
// not emit a new culling rect. React re-renders for culling only when a cell
// boundary is crossed (~once per 64px of panning), not every pan frame.
// Zoom changes always emit (they rescale the rect + pixelRatio + handles).
const CELL = 64;

function quantize(n: number) {
  return Math.floor(n / CELL) * CELL;
}

function computeRect(
  camera: { x: number; y: number; zoom: number },
  viewportSize: ViewportSize,
): ViewportRect {
  const { zoom } = camera;
  // Quantize the camera origin so panning within a cell returns the same rect.
  const qx = quantize(camera.x);
  const qy = quantize(camera.y);
  return {
    x: -qx / zoom,
    y: -qy / zoom,
    width: viewportSize.width / zoom,
    height: viewportSize.height / zoom,
  };
}

function rectsEqual(a: ViewportRect, b: ViewportRect): boolean {
  return a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height;
}

/**
 * Viewport rect in world (layout) coordinates, used for culling off-screen
 * boards. Subscribes the store camera but only emits a new rect when the
 * quantized camera origin OR zoom OR viewport size changes — so panning inside
 * a 64px cell does NOT trigger a re-render. The imperative `stage.position()`
 * subscribe in `ArtworkCanvasStage` keeps the Konva stage visually in sync
 * every frame; this rect is only for culling, which tolerates 64px of lag.
 *
 * `viewportSize` must be reference-stable across same-dimension renders
 * (the parent's `setViewportSize` already guarantees this).
 */
export function useArtworkCullingRect(viewportSize: ViewportSize): ViewportRect {
  const [rect, setRect] = useState<ViewportRect>(() =>
    computeRect(useArtworkEditorStore.getState().camera, viewportSize),
  );

  useEffect(() => {
    const baseline = computeRect(useArtworkEditorStore.getState().camera, viewportSize);
    // Guard: the initializer already computed an equal rect on mount, and a
    // viewportSize identity change can carry identical values — skip the
    // write so the Stage does not re-render for nothing.
    setRect((prev) => (rectsEqual(prev, baseline) ? prev : baseline));

    let prev = baseline;
    return useArtworkEditorStore.subscribe((s, p) => {
      if (s.camera === p.camera) return;
      const next = computeRect(s.camera, viewportSize);
      if (rectsEqual(next, prev)) return;
      prev = next;
      setRect(next);
    });
  }, [viewportSize]);

  return rect;
}
