'use client';

import { useEffect, type RefObject } from 'react';

import type { ArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/schema';
import { applyLayoutCorrection, useArtworkEditorStore } from '@/stores/artworkEditorStore';
import { isAutoHeightText } from '@makeit-pod/core/artwork/layers/text/textLayoutMode';
import {
  isAnyDragActive,
  isAnyJustDragged,
  resetJustDragged,
} from '@/components/artwork/editor/layers/text/artworkTextWarpHelpers';

type UseFitLayoutSyncArgs = {
  layoutId: string;
  layer: ArtworkTextLayer;
  isMeshWarp: boolean;
  /** Live measured (content) size from the render node. */
  measuredSize: { width: number; height: number };
  /** True while the user is actively resizing — suppresses the async write. */
  isResizingRef: RefObject<boolean>;
  /** Bumped on drag-end / re-render so the effect re-runs to sync bounds even
   *  when measuredSize hasn't changed (the knot drag may shift bounds only). */
  renderNonce: number;
  isMeasureStale?: boolean;
  /** The mesh warp changed since the last measure (a knot drag's commit): wait for it. */
  isMeshMeasureStale?: boolean;
};

/**
 * Keeps the stored bounds in sync with the measured content size:
 *   • `fit-width`  — only height follows; width stays user-controlled.
 *   • `scale-text` — neither axis follows; font scales to fill the user-controlled box.
 *   • mesh warps (distort/wave/wrap) — both axes follow the warped ink box so the
 *     panel W/H track the real size after handle edits (the geometry lives in the
 *     warp payload, not in width/height). Rounded to match the integer W/H inputs.
 *
 * Bails on `isResizingRef` so it doesn't fight `handleResize`'s synchronous write.
 *
 * For mesh warps the sync is deferred to drag-commit: while a knot drag is active
 * (`isAnyDragActive`) the effect bails, and it only runs once after the drag ends
 * (`isAnyJustDragged` flips true→false via `resetJustDragged`). Panel/canvas-resize
 * input already sets bounds directly via resizeTextLayer — syncing would fight the
 * user's value and cause different layers to diverge to different measured widths.
 */
export function useFitLayoutSync({
  layoutId,
  layer,
  isMeshWarp,
  measuredSize,
  isResizingRef,
  renderNonce,
  isMeasureStale = false,
  isMeshMeasureStale = false,
}: UseFitLayoutSyncArgs): void {
  // Only mesh warps sync width — plain text owns its width in both modes.
  const syncsHeight = isMeshWarp || isAutoHeightText(layer);
  const isCircleWarp = layer.warp?.type === 'circle';

  useEffect(() => {
    if (!syncsHeight || isCircleWarp) return;
    if (isResizingRef.current) return;
    if (!isMeshWarp && isMeasureStale) return;
    // The commit may already store the new size: syncing to the measure of the previous
    // warp would undo it (and use up the drag's one sync).
    if (isMeshWarp && isMeshMeasureStale) return;
    // renderNonce is the re-run trigger for mesh-warp drag commits (module
    // flags aren't reactive), so reference it to satisfy the deps rule.
    void renderNonce;

    // For mesh warps, defer the sync until after a knot drag commit.
    if (isMeshWarp) {
      if (isAnyDragActive()) return;
      const justDragged = isAnyJustDragged();
      // Sync only right after a drag commit (justDragged true). Once we sync,
      // resetJustDragged clears the flag so subsequent non-drag measure changes
      // don't re-sync (panel/canvas-resize sets bounds directly).
      if (!justDragged) return;
      resetJustDragged();
    }

    const nextWidth = isMeshWarp ? Math.max(1, Math.round(measuredSize.width)) : layer.width;
    const nextHeight = Math.max(
      1,
      isMeshWarp ? Math.round(measuredSize.height) : measuredSize.height,
    );
    if (layer.width === nextWidth && layer.height === nextHeight) return;

    // A re-measure is not an edit: keep it out of undo history (e.g. text in a
    // just-placed object, or after undoing back to a pre-measure snapshot).
    applyLayoutCorrection(() =>
      useArtworkEditorStore.getState().updateTextBounds(layoutId, layer.id, {
        width: nextWidth,
        height: nextHeight,
        rotation: layer.rotation,
      }),
    );
  }, [
    layoutId,
    layer.height,
    layer.id,
    layer.rotation,
    layer.width,
    isMeshWarp,
    isCircleWarp,
    isMeasureStale,
    isMeshMeasureStale,
    isResizingRef,
    syncsHeight,
    measuredSize.width,
    measuredSize.height,
    renderNonce,
  ]);
}
