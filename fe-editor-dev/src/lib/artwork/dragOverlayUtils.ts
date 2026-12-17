import type Konva from 'konva';

import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import {
  boardLocalToWorld,
  resolveDragFloatTarget,
} from '@makeit-pod/core/artwork/commands/layoutDrop';

export const ARTWORK_DRAG_OVERLAY_LAYER_NAME = 'artwork-drag-overlay';

/**
 * Returns true when the node currently lives in the dedicated drag-overlay Konva
 * Layer (stage coords), false when it's still inside a board Group (board-local
 * coords). Guards against fake Konva nodes used in unit tests (no `getLayer`).
 */
export function isInDragOverlay(node: Konva.Node | null | undefined): boolean {
  if (!node) return false;
  const layer = (node as { getLayer?: () => Konva.Layer | null }).getLayer?.();
  if (!layer) return false;
  if (typeof layer.name !== 'function') return false;
  return layer.name() === ARTWORK_DRAG_OVERLAY_LAYER_NAME;
}

/**
 * Reads a layout's board origin (xCoordinate/yCoordinate) from the editor store.
 * Returns `{x:0,y:0}` when the layout is missing so callers can compute safely.
 */
export function getBoardOrigin(layoutId: string): { x: number; y: number } {
  const layout = useArtworkEditorStore.getState().layoutItems.find((l) => l.id === layoutId);
  return {
    x: layout?.xCoordinate ?? 0,
    y: layout?.yCoordinate ?? 0,
  };
}

/**
 * Lifts a node into the always-on-top drag-overlay Layer so it paints above
 * every board. Converts its position from board-local coords (inside the board
 * Group) to stage coords (overlay layer) by adding the board origin — the drag
 * handlers already invert this via `getBoardOrigin` when `isInDragOverlay`.
 * No-op when the node is not attached to a stage or already in the overlay.
 */
export function liftNodeToDragOverlay(node: Konva.Node | null | undefined, layoutId: string): void {
  if (!node || isInDragOverlay(node)) return;
  const stage = (node as { getStage?: () => Konva.Stage | null }).getStage?.();
  const overlayLayer = stage?.findOne(`.${ARTWORK_DRAG_OVERLAY_LAYER_NAME}`) as Konva.Layer | null;
  if (!overlayLayer) return;
  const origin = getBoardOrigin(layoutId);
  node.position({ x: node.x() + origin.x, y: node.y() + origin.y });
  node.moveTo(overlayLayer);
}

/**
 * Moves a node currently in the drag-overlay Layer back into its board Group.
 * Converts the node's position from stage coords (overlay) to board-local coords
 * (board Group) by subtracting the board origin, then `moveTo`s it into the board
 * Group node. Safe to call when the node is already inside a board Group — in that
 * case it's a no-op.
 *
 * Use this on drag-end for the same-layout / outOfBounds cases where the store does
 * NOT change `layoutId` (so React does NOT re-mount the node into a board Group).
 * Without this, react-konva would set the node's `x`/`y` props to board-local values
 * on the next re-render while the node still lives in the overlay (stage coords),
 * causing the node to jump by the board origin offset.
 */
export function moveNodeBackToBoard(node: Konva.Node | null | undefined, layoutId: string): void {
  if (!node) return;
  if (!isInDragOverlay(node)) return;
  const origin = getBoardOrigin(layoutId);
  // Look up the board Group lazily — only reached on actual return ticks (the
  // common same-board drag path early-returns above and skips this stage scan).
  const group = (node.getStage?.()?.findOne(`#layout-${layoutId}`) as Konva.Group | null) ?? null;
  if (group) {
    node.x(node.x() - origin.x);
    node.y(node.y() - origin.y);
    node.moveTo(group);
    const layer = group.getLayer();
    layer?.batchDraw();
  } else {
    // Board group missing (shouldn't happen mid-drag): at least convert the
    // position back to board-local so the node is not stranded at stage coords.
    node.x(node.x() - origin.x);
    node.y(node.y() - origin.y);
    node.getLayer()?.batchDraw();
  }
}

/**
 * Per-dragmove-tick sync between a dragged node and the always-on-top drag
 * overlay: lifts the node (and unclips it — the frame's clipFunc stops clipping
 * while the node lives in the overlay) whenever a majority of the layer has left
 * its source board, and restores it into the board group otherwise. `enabled`
 * is the caller's nested-layer guard — group children use group-local coords and
 * never float. The AABB is board-local (converted to world internally).
 */
export function syncNodeDragOverlay(
  node: Konva.Node | null | undefined,
  layoutId: string,
  boardLocalAabb: { x: number; y: number; width: number; height: number },
  enabled: boolean,
): void {
  if (!node || !enabled) return;
  const allLayouts = useArtworkEditorStore.getState().layoutItems;
  const sourceLayout = allLayouts.find((l) => l.id === layoutId);
  if (!sourceLayout) return;
  const world = boardLocalToWorld(boardLocalAabb.x, boardLocalAabb.y, sourceLayout);
  const { floating } = resolveDragFloatTarget(
    { x: world.x, y: world.y, width: boardLocalAabb.width, height: boardLocalAabb.height },
    sourceLayout,
  );
  if (floating) {
    liftNodeToDragOverlay(node, layoutId);
  } else {
    moveNodeBackToBoard(node, layoutId);
  }
}
