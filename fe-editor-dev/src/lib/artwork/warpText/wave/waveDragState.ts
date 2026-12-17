import type { ArtworkTextWaveKnots } from '@makeit-pod/core/artwork/layers/text/warp/engine/wave/waveTypes';
import type { TextGeometry } from '@makeit-pod/core/artwork/engines/text/types';

/**
 * Module-level state coordinating a wave-warp anchor/handle drag OR corner resize
 * across components.
 *
 * `active` — set while an anchor/handle is being dragged. ArtworkTextRenderNode reads
 * it to skip the expensive async layout pipeline and run only transformGeometryToWave
 * during drag preview. Cleared before handleCommit writes to the store so the final
 * render still fires.
 *
 * `justDragged` — set when a drag ends. Releasing a handle synthesizes a DOM `click`
 * on the board <button>; ArtworkBoardCard's handleBoardClick reads this to suppress
 * that click so the layer stays selected and the wave handles don't disappear.
 *
 * `resizeFontSize` — font size at the moment a corner-resize drag starts.  The render
 * node fast path scales the cached base geometry by `newFontSize / resizeFontSize`
 * instead of re-running opentype layout every frame (sync, no jitter).
 *
 * `previewKnots` — the latest display-space knots during a drag. WaveWarpHandles writes
 * to this on every pointer move (no store update). ArtworkTextRenderNode reads it in
 * its fast path and warps + setRenderState + onWarpMeta + onMeasure in the same tick.
 * Cleared on dragEnd after the commit callback fires.
 *
 * `baseGeometry` — the last un-warped base geometry from the render node. Set
 * whenever `baseGeometryRef` is updated. Used by `resizeMesh` to pre-compute the
 * warped geometry synchronously so the first commit draws correct text.
 *
 * `resizeGeometry` — pre-computed warped geometry set by `resizeMesh` during
 * a corner resize. The render node reads it in its `sceneFunc` (via
 * `waveDragState.resizeFontSize > 0`) to draw the correct text in the first commit.
 *
 * `resizeBounds` — `geometry.bounds` from `resizeGeometry`, stored separately so
 * the render node can compute `contentOffsetX/Y` without reading the full geometry
 * object synchronously.
 *
 * `commitBase` — the scaled base geometry a corner-resize warped on its last move,
 * tagged with the font size and text identity it was built for. The post-commit
 * full render reuses it (instead of re-laying out at the new font) so the commit
 * geometry equals the drag preview exactly — zero release snap. Self-expiring:
 * only accepted while the layer's text keys and font still match.
 */
export const waveDragState: {
  activeLayerId: string | null;
  /** The layer id currently being corner-resized. Per-layer scoping: without it
   *  every wave layer that re-renders during a sibling's resize would read this
   *  layer's `resizeGeometry` (React.memo is defeated by fresh callback props on
   *  every store update). */
  resizeLayerId: string | null;
  active: boolean;
  justDragged: boolean;
  resizeFontSize: number;
  previewKnots: ArtworkTextWaveKnots | null;
  previewBounds: { width: number; height: number } | null;
  baseGeometry: TextGeometry | null;
  /** The layer id that produced `baseGeometry`. resizeMesh must only precompute a
   *  preview from ITS OWN layer's base — the singleton is overwritten by the last
   *  layout that ran, so a sibling's text could otherwise warp with this layer's knots. */
  baseGeometryLayerId: string | null;
  resizeGeometry: TextGeometry | null;
  resizeBounds: { x: number; y: number };
  commitBase: { geometry: TextGeometry; fontSize: number; textKey: string } | null;
  lastResizeGeometry: TextGeometry | null;
  lastResizeLayerId: string | null;
  fastPathCallback: (() => void) | null;
  liveGeometry: TextGeometry | null;
  /** Called when `active` transitions to false. Used by `useReactiveWarpCache`
   *  to sync final bounds after a drag without a continuous rAF loop. */
  onDragEnd: (() => void) | null;
  /** Set by the mounted wave handles so the curve slider can preview knots the same
   *  way a handle drag does (no store write until the slider is released). */
  externalPreview: {
    layerId: string;
    push: (knots: ArtworkTextWaveKnots) => void;
    clear: () => void;
  } | null;
} = {
  activeLayerId: null,
  resizeLayerId: null,
  active: false,
  justDragged: false,
  resizeFontSize: 0,
  previewKnots: null,
  previewBounds: null,
  baseGeometry: null,
  baseGeometryLayerId: null,
  resizeGeometry: null,
  resizeBounds: { x: 0, y: 0 },
  commitBase: null,
  lastResizeGeometry: null,
  lastResizeLayerId: null,
  fastPathCallback: null,
  liveGeometry: null,
  onDragEnd: null,
  externalPreview: null,
};
