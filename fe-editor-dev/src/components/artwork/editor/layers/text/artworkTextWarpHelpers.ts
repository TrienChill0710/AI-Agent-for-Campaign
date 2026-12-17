import {
  TEXT_SELECTION_HANDLE_MARGIN,
  MIN_TEXT_CONTENT_SIZE,
} from '@/constants/artworkEditor.constants';
import {
  type ArtworkTextLayer,
  isArtworkTextLayer,
} from '@makeit-pod/core/artwork/layers/text/schema';
import { clampTextBoxIntoBoard } from '@makeit-pod/core/artwork/insertion/textInsertion';
import type { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import { distortDragState } from '@/lib/artwork/warpText/distort/distortDragState';
import { waveDragState } from '@/lib/artwork/warpText/wave/waveDragState';
import { wrapDragState } from '@/lib/artwork/warpText/wrap/wrapDragState';

export const MIN_CONTENT_SIZE = MIN_TEXT_CONTENT_SIZE;

export const WARP_BOUNDS_DEFAULT = (layer: ArtworkTextLayer) => ({
  x: 0,
  y: -layer.font.size / 2,
});

export function clampTextBoxToBoard(
  x: number,
  y: number,
  boxWidth: number,
  boxHeight: number,
  boardWidth: number,
  boardHeight: number,
): { x: number; y: number } {
  return clampTextBoxIntoBoard(
    x,
    y,
    boxWidth,
    boxHeight,
    boardWidth,
    boardHeight,
    TEXT_SELECTION_HANDLE_MARGIN,
  );
}

/** Resolve the current layer position from the store, falling back to the prop layer. */
export function resolveLayerPosition(
  store: ReturnType<typeof useArtworkEditorStore.getState>,
  layoutId: string,
  layerId: string,
  layer: ArtworkTextLayer,
): { x: number; y: number } {
  let currentX = layer.xCoordinate;
  let currentY = layer.yCoordinate;
  const layout = store.layoutItems.find((item) => item.id === layoutId);
  const textLayer = layout?.layers?.find(
    (l): l is ArtworkTextLayer => isArtworkTextLayer(l) && l.id === layerId,
  );
  if (textLayer) {
    currentX = textLayer.xCoordinate;
    currentY = textLayer.yCoordinate;
  }
  return { x: currentX, y: currentY };
}

/** Compute the board-space shift for a flipped/rotated layer after a warp-bounds delta.
 * Used by handleWarpMeta (full-size delta). Returns null when negligible. */
export function computeWarpBoundsShift(
  deltaX: number,
  deltaY: number,
  layer: ArtworkTextLayer,
): { shiftX: number; shiftY: number } | null {
  const rad = ((layer.rotation ?? 0) * Math.PI) / 180;
  const cosT = Math.cos(rad);
  const sinT = Math.sin(rad);
  const signX = layer.transform.flipX ? -1 : 1;
  const signY = layer.transform.flipY ? -1 : 1;
  const shiftX = deltaX * (1 - signX * cosT) + signY * sinT * deltaY;
  const shiftY = deltaY * (1 - signY * cosT) - signX * sinT * deltaX;
  if (Math.abs(shiftX) <= 0.001 && Math.abs(shiftY) <= 0.001) return null;
  return { shiftX, shiftY };
}

/** Compute the board-space shift for a flipped/rotated layer after a measured-size delta.
 * Used by handleMeasure (half-size delta). Returns null when negligible. */
export function computeMeasuredSizeShift(
  deltaW: number,
  deltaH: number,
  layer: ArtworkTextLayer,
): { shiftX: number; shiftY: number } | null {
  const rad = ((layer.rotation ?? 0) * Math.PI) / 180;
  const cosT = Math.cos(rad);
  const sinT = Math.sin(rad);
  const signX = layer.transform.flipX ? -1 : 1;
  const signY = layer.transform.flipY ? -1 : 1;
  const shiftX = (deltaW / 2) * (1 - signX * cosT) + (signY * deltaH * sinT) / 2;
  const shiftY = (deltaH / 2) * (1 - signY * cosT) - (signX * deltaW * sinT) / 2;
  if (Math.abs(shiftX) <= 0.001 && Math.abs(shiftY) <= 0.001) return null;
  return { shiftX, shiftY };
}

/**
 * True while ANY warp gesture is in flight: a knot handle drag, OR a bounding-box
 * resize (distort/wave/wrap in 'normal' mode). Single source of truth for the
 * gesture gate — the render pipeline and the warp-state hook both read it so the
 * measure/warp-meta write-back from the render node stays suppressed while
 * `resizeMesh` owns the bounds (otherwise the eagerly-pushed values ping-pong
 * with the renderer-derived ones until React "Maximum update depth exceeded").
 */
export function isAnyDragActive(): boolean {
  return (
    distortDragState.active ||
    waveDragState.active ||
    wrapDragState.active ||
    distortDragState.resizeActive ||
    waveDragState.resizeFontSize > 0 ||
    wrapDragState.resizeActive
  );
}

/** True while the text layer's Konva group is being dragged (translating the
 * whole layer, not a warp knot). Used to freeze warp-bounds/measure state
 * writes — the mesh is rigid under translation so bounds don't change. */
export const layerGroupDragState = { active: false };

export function setLayerGroupDragActive(value: boolean): void {
  layerGroupDragState.active = value;
}

export function isAnyJustDragged(): boolean {
  return distortDragState.justDragged || waveDragState.justDragged || wrapDragState.justDragged;
}

export function resetJustDragged(): void {
  distortDragState.justDragged = false;
  waveDragState.justDragged = false;
  wrapDragState.justDragged = false;
}
