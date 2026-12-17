import { isArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/schema';
import { isAutoHeightText } from '@makeit-pod/core/artwork/layers/text/textLayoutMode';
import { findLayerContextInLayout } from '@makeit-pod/core/artwork/queries/findLayerInLayouts';
import { applyLayerBounds } from '@/lib/artwork/applyLayerBounds';
import { artworkLayerSet } from '@/lib/artwork/layerSet';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';

export function fitLayerToLayout(layoutId: string, layerId: string): void {
  const state = useArtworkEditorStore.getState();
  const found = findLayerContextInLayout(artworkLayerSet, state.layoutItems, layoutId, layerId);

  if (!found || found.context.ancestors.length > 0) return;
  const { board } = found;
  const { layer } = found.context;
  const followsContentHeight = isArtworkTextLayer(layer) && isAutoHeightText(layer);
  applyLayerBounds(state, layoutId, layer, {
    xCoordinate: 0,
    yCoordinate: 0,
    width: board.width,
    ...(followsContentHeight ? {} : { height: board.height }),
  });
  state.commitCanvas();
}

/**
 * Fit a layer that must keep a width / height `aspect` (e.g. a square QR code or a grid):
 * the largest box with that aspect inside the layout, centred. Top-level layers only.
 */
export function fitLayerToLayoutContained(layoutId: string, layerId: string, aspect: number): void {
  if (!(aspect > 0) || !Number.isFinite(aspect)) return;
  const state = useArtworkEditorStore.getState();
  const found = findLayerContextInLayout(artworkLayerSet, state.layoutItems, layoutId, layerId);
  // Group children use group-local coordinates; fit top-level layers only.
  if (!found || found.context.ancestors.length > 0) return;
  const { board } = found;
  const width = Math.min(board.width, board.height * aspect);
  const height = width / aspect;
  state.updateLayerBounds(layoutId, layerId, {
    xCoordinate: Math.round((board.width - width) / 2),
    yCoordinate: Math.round((board.height - height) / 2),
    width,
    height,
  });
  state.commitCanvas();
}
