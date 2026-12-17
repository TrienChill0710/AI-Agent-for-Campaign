import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import type { SelectableArtworkLayer } from '@makeit-pod/core/artwork/layers/types';
import {
  type DragTargetOptions,
  dropAabbAtPoint,
  layerDropAabb,
  pickDropLayout,
} from '@makeit-pod/core/artwork/commands/layoutDrop';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import { editorTextMeasurements } from '@/lib/artwork/textMeasurements';
import { artworkTextWarps } from '@/lib/artwork/layerSet';

export type CrossLayoutDropResult = {
  handled: boolean;
  outOfBounds: boolean;
  worldX: number;
  worldY: number;
  clampedBoardLocalX: number;
  clampedBoardLocalY: number;
};

/** Moves the layer to `target` when it differs from its source board. */
function commitDrop(
  layerId: string,
  worldX: number,
  worldY: number,
  sourceLayout: ArtworkLayoutItem,
  target: ArtworkLayoutItem,
): CrossLayoutDropResult {
  const handled = target.id !== sourceLayout.id;
  if (handled) {
    useArtworkEditorStore
      .getState()
      .moveLayerToLayout(
        layerId,
        sourceLayout.id,
        target.id,
        worldX - target.xCoordinate,
        worldY - target.yCoordinate,
      );
  }
  return {
    handled,
    outOfBounds: false,
    worldX,
    worldY,
    clampedBoardLocalX: worldX - target.xCoordinate,
    clampedBoardLocalY: worldY - target.yCoordinate,
  };
}

function outOfBounds(
  worldX: number,
  worldY: number,
  boardLocalX: number,
  boardLocalY: number,
): CrossLayoutDropResult {
  return {
    handled: false,
    outOfBounds: true,
    worldX,
    worldY,
    clampedBoardLocalX: boardLocalX,
    clampedBoardLocalY: boardLocalY,
  };
}

/**
 * Resolve a cross-layout drag: if the layer was dragged to a different layout,
 * move it there and commit. Returns whether the cross-layout move was handled.
 *
 * `outOfBounds` is true when the drop point lies outside every layout — callers
 * should revert the layer to its pre-drag position and skip committing the new
 * coordinates.
 *
 * Callers should always call `store.commitCanvas()` after this function,
 * regardless of the return value.
 */
export function resolveCrossLayoutDrop(
  layerId: string,
  boardLocalX: number,
  boardLocalY: number,
  sourceLayout: ArtworkLayoutItem,
  allLayouts: readonly ArtworkLayoutItem[],
  options?: DragTargetOptions,
  layerSize?: { width: number; height: number },
): CrossLayoutDropResult {
  const worldX = boardLocalX + sourceLayout.xCoordinate;
  const worldY = boardLocalY + sourceLayout.yCoordinate;
  const aabb = dropAabbAtPoint(worldX, worldY, layerSize);
  const target = pickDropLayout(aabb, allLayouts, sourceLayout.id, options);
  if (!target) return outOfBounds(worldX, worldY, boardLocalX, boardLocalY);
  return commitDrop(layerId, worldX, worldY, sourceLayout, target);
}

/**
 * Variant of {@link resolveCrossLayoutDrop} that hit-tests the layer's **visual** bounds
 * (see `layerDropAabb`): a mesh-warped text layer can leave its board while its stored
 * origin is still inside.
 */
export function resolveLayerCrossLayoutDrop(
  layer: SelectableArtworkLayer,
  boardLocalX: number,
  boardLocalY: number,
  sourceLayout: ArtworkLayoutItem,
  allLayouts: readonly ArtworkLayoutItem[],
  options?: DragTargetOptions,
): CrossLayoutDropResult {
  const worldX = boardLocalX + sourceLayout.xCoordinate;
  const worldY = boardLocalY + sourceLayout.yCoordinate;
  const aabb = layerDropAabb(artworkTextWarps, editorTextMeasurements, layer, worldX, worldY);
  const target = pickDropLayout(aabb, allLayouts, sourceLayout.id, options);
  if (!target) return outOfBounds(worldX, worldY, boardLocalX, boardLocalY);
  return commitDrop(layer.id, worldX, worldY, sourceLayout, target);
}
