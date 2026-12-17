import { ARTWORK_MAX_ZOOM, ARTWORK_MIN_ZOOM } from '@/constants/artworkEditor.constants';
import type { ArtworkLayoutCamera } from '@makeit-pod/core/artwork/model/layout';

/** Left/right/top/bottom inset when fitting a rect into the viewport. */
export const FIT_PADDING = 80;

export type ViewportSize = { width: number; height: number };

export type WorldRect = { x: number; y: number; width: number; height: number };

export function toBoardRect(board: {
  xCoordinate: number;
  yCoordinate: number;
  width: number;
  height: number;
}): WorldRect {
  return { x: board.xCoordinate, y: board.yCoordinate, width: board.width, height: board.height };
}

/**
 * The viewport expressed in world (layout) coordinates, derived the same way
 * as the culling rect: `world = (screen - camera) / zoom`.
 */
export function computeWorldViewportRect(
  camera: Pick<ArtworkLayoutCamera, 'x' | 'y' | 'zoom'>,
  viewport: ViewportSize,
): WorldRect {
  const zoom = camera.zoom > 0 ? camera.zoom : 1;
  return {
    x: 0 - camera.x / zoom,
    y: 0 - camera.y / zoom,
    width: viewport.width / zoom,
    height: viewport.height / zoom,
  };
}

/**
 * True when the rect shares no area with the viewport at all. A rect touching
 * the viewport edge is still considered in view (matches the mockup editor).
 */
export function isWorldRectFullyOutside(aabb: WorldRect, viewportRect: WorldRect): boolean {
  return (
    aabb.x + aabb.width < viewportRect.x ||
    aabb.x > viewportRect.x + viewportRect.width ||
    aabb.y + aabb.height < viewportRect.y ||
    aabb.y > viewportRect.y + viewportRect.height
  );
}

/** Axis-aligned bounding box covering every input rect (null for empty input). */
export function unionWorldRects(rects: readonly WorldRect[]): WorldRect | null {
  if (rects.length === 0) return null;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const rect of rects) {
    minX = Math.min(minX, rect.x);
    minY = Math.min(minY, rect.y);
    maxX = Math.max(maxX, rect.x + rect.width);
    maxY = Math.max(maxY, rect.y + rect.height);
  }
  return { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
}

/**
 * A camera that keeps the current zoom but re-centers the viewport on the
 * given world rect (mirrors `resolveBoardFocusCamera`).
 */
export function resolveFocusCameraForRect(
  camera: Pick<ArtworkLayoutCamera, 'x' | 'y' | 'zoom'>,
  viewport: ViewportSize,
  rect: WorldRect,
): ArtworkLayoutCamera {
  const zoom = camera.zoom > 0 ? camera.zoom : 1;
  return {
    x: viewport.width / 2 - (rect.x + rect.width / 2) * zoom,
    y: viewport.height / 2 - (rect.y + rect.height / 2) * zoom,
    zoom,
  };
}

/**
 * A camera that zooms the given world rect to fit the viewport with padding
 * (clamped to the editor zoom range) — a per-rect zoom-to-fit. Falls back to a
 * same-zoom re-center when the rect has no area.
 */
export function resolveFitCameraForRect(
  camera: Pick<ArtworkLayoutCamera, 'x' | 'y' | 'zoom'>,
  viewport: ViewportSize,
  rect: WorldRect,
): ArtworkLayoutCamera {
  if (rect.width <= 0 || rect.height <= 0) {
    return resolveFocusCameraForRect(camera, viewport, rect);
  }
  const availableWidth = Math.max(viewport.width - FIT_PADDING * 2, 1);
  const availableHeight = Math.max(viewport.height - FIT_PADDING * 2, 1);
  const zoom = Math.max(
    ARTWORK_MIN_ZOOM,
    Math.min(
      ARTWORK_MAX_ZOOM,
      Math.min(availableWidth / rect.width, availableHeight / rect.height),
    ),
  );
  return {
    x: viewport.width / 2 - (rect.x + rect.width / 2) * zoom,
    y: viewport.height / 2 - (rect.y + rect.height / 2) * zoom,
    zoom,
  };
}
