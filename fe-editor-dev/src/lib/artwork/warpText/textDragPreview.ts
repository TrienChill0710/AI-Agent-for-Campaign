import type { TextResizeEdit } from '@makeit-pod/core/artwork/layers/text/commands';
import {
  type ArtworkTextLayer,
  isArtworkTextLayer,
} from '@makeit-pod/core/artwork/layers/text/schema';
import { findLayerInLayout } from '@makeit-pod/core/artwork/queries/findLayerInLayouts';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import { artworkLayerSet } from '@/lib/artwork/layerSet';

/**
 * The edit a warped text's handle drag shows before it commits, per layer: circle text's
 * arc endpoints, corner resize and rotate, and the box resize of distort / wave / wrap
 * text. The drag writes here on every move and only the layer's canvas item re-renders;
 * the store gets the edit once, on drag end (`resizeTextLayer`). Writing the store on every
 * move re-rendered the whole editor each time.
 */
const previews = new Map<string, TextResizeEdit>();
const listeners = new Map<string, Set<() => void>>();

function emit(layerId: string): void {
  for (const listener of listeners.get(layerId) ?? []) listener();
}

export function getTextDragPreview(layerId: string): TextResizeEdit | null {
  return previews.get(layerId) ?? null;
}

export function setTextDragPreview(layerId: string, edit: TextResizeEdit | null): void {
  if (edit) previews.set(layerId, edit);
  else if (!previews.delete(layerId)) return;
  emit(layerId);
}

export function subscribeTextDragPreview(layerId: string, listener: () => void): () => void {
  const layerListeners = listeners.get(layerId) ?? new Set<() => void>();
  layerListeners.add(listener);
  listeners.set(layerId, layerListeners);

  return () => {
    layerListeners.delete(listener);
    if (layerListeners.size === 0 && listeners.get(layerId) === layerListeners) {
      listeners.delete(layerId);
    }
  };
}

/**
 * Whether `edit` still applies to `layer`. A drag previews the warp it started on; an undo
 * that changes the layer's warp type mid-drag makes the preview stale, and the layer wins.
 */
export function textDragPreviewApplies(
  layer: Pick<ArtworkTextLayer, 'warp'>,
  edit: TextResizeEdit,
): boolean {
  return !edit.warp || edit.warp.type === layer.warp.type;
}

/**
 * The store takes the previewed edit of `layerId` in one write, and the preview ends. A
 * preview the stored layer no longer matches (`textDragPreviewApplies`) is dropped instead.
 */
export function flushTextDragPreview(layoutId: string, layerId: string): void {
  const edit = previews.get(layerId);
  if (edit) {
    const state = useArtworkEditorStore.getState();
    const layer = findLayerInLayout(
      artworkLayerSet,
      state.layoutItems,
      layoutId,
      layerId,
      isArtworkTextLayer,
    );
    if (layer && textDragPreviewApplies(layer, edit)) {
      state.resizeTextLayer(layoutId, layerId, edit);
    }
  }
  setTextDragPreview(layerId, null);
}

/**
 * Ends a drag on `layerId`: the store takes the previewed edit in one write, then the
 * canvas commits (one undo step, as when every move wrote the store).
 */
export function commitTextDragPreview(layoutId: string, layerId: string): void {
  flushTextDragPreview(layoutId, layerId);
  useArtworkEditorStore.getState().commitCanvas();
}
