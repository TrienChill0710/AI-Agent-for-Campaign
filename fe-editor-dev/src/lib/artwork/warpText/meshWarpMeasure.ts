import type { ArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/schema';
import type { ArtworkTextWarp } from '@makeit-pod/core/artwork/layers/text/warp/engine/types';
import { distortDragState } from '@/lib/artwork/warpText/distort/distortDragState';
import { waveDragState } from '@/lib/artwork/warpText/wave/waveDragState';
import { wrapDragState } from '@/lib/artwork/warpText/wrap/wrapDragState';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';

type MeshWarpMeasure = (layer: ArtworkTextLayer) => { width: number; height: number } | null;

/**
 * Per layer, the content size a distort / wave / wrap layer measures at with another warp,
 * worked out the way its render node's full render does (same base layout, same warp).
 * The render node registers it; a knot drag's commit reads it to write the size together
 * with the warp, so the measure after the commit finds the size already stored and the
 * editor does not render a second time for `useFitLayoutSync`.
 */
const measures = new Map<string, MeshWarpMeasure>();

export function setMeshWarpMeasure(layerId: string, measure: MeshWarpMeasure): void {
  measures.set(layerId, measure);
}

/** Removes `measure` for `layerId`, unless another render node registered since. */
export function clearMeshWarpMeasure(layerId: string, measure: MeshWarpMeasure | null): void {
  if (measure && measures.get(layerId) === measure) measures.delete(layerId);
}

/** The size `layer` (with its new warp) will measure at, or null when not known. */
export function measureMeshWarp(layer: ArtworkTextLayer): { width: number; height: number } | null {
  return measures.get(layer.id)?.(layer) ?? null;
}

/**
 * The size to store with a dragged warp: what the layer measures at with it, provided that
 * size holds once stored (some wave and wrap shapes are laid out from the layer's width and
 * height, so the stored size changes what is measured). Null when it does not.
 */
function settledMeshWarpSize(layer: ArtworkTextLayer): { width: number; height: number } | null {
  const size = measureMeshWarp(layer);
  if (!size) return null;
  const again = measureMeshWarp({ ...layer, ...size });
  return again && again.width === size.width && again.height === size.height ? size : null;
}

/**
 * Commits a warp edit on a distort / wave / wrap layer, then the canvas (one undo step).
 * After a knot drag the size it measures at is written in the same store write (one
 * editor render); `useFitLayoutSync` only follows the measure after a drag, so other edits
 * (a knot inserted by a click) keep the size the user set. Without a settled size only the
 * warp is written and `useFitLayoutSync` stores the size after the drag.
 */
export function commitMeshWarp(
  layoutId: string,
  layer: ArtworkTextLayer,
  warp: ArtworkTextWarp,
): void {
  const store = useArtworkEditorStore.getState();
  const dragged =
    distortDragState.justDragged || waveDragState.justDragged || wrapDragState.justDragged;
  const size = dragged ? settledMeshWarpSize({ ...layer, warp }) : null;
  if (size) {
    store.resizeTextLayer(layoutId, layer.id, {
      warp,
      bounds: { ...size, rotation: layer.rotation },
    });
  } else {
    store.updateTextWarp(layoutId, layer.id, warp);
  }
  store.commitCanvas();
}
