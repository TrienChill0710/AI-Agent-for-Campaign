import type { DistortPoints } from '@makeit-pod/core/artwork/layers/text/warp/engine/distort/distortTypes';
import type { TextGeometry } from '@makeit-pod/core/artwork/engines/text/types';

/**
 * Module-level state coordinating a distort-warp handle drag OR corner resize
 * across components.
 *
 * `active` — set while a MESH HANDLE is being dragged.  ArtworkTextRenderNode
 * reads it to skip the expensive async layout + transformGeometryToDistort
 * pipeline during drag preview.  It is cleared before handleCommit writes to the
 * store so the final render still fires.
 *
 * `resizeActive` — set while a selection-chrome CORNER HANDLE is being dragged
 * (corner resize).  Same purpose: lets the render node take the sync geometry-only
 * fast path every frame instead of the async full path.
 *
 * `justDragged` — set when a handle drag ends.  Releasing a handle synthesizes a
 * DOM `click` on the board <button>; ArtworkBoardCard's handleBoardClick reads
 * this flag to suppress that click (and reset it), so the board isn't reselected
 * and the text layer stays selected — otherwise the distort outline disappears.
 *
 * `previewPoints` — the latest DistortPoints during a drag. DistortWarpCanvas writes
 * to this on every pointer move (no store update, no React re-render of the store
 * chain). ArtworkTextRenderNode reads it in its fast path and warps + setRenderState
 * + onWarpMeta + onMeasure in the same tick. Cleared on dragEnd after commit.
 *
 * `baseGeometry` — the last un-warped base geometry from the render node. Set
 * whenever `baseGeometryRef` is updated. Used by `resizeMesh` to pre-compute the
 * warped geometry synchronously so the first commit draws correct text.
 *
 * `resizeGeometry` — pre-computed warped geometry set by `resizeMesh` during
 * a corner resize. The render node reads it in its `sceneFunc` (via
 * `distortDragState.resizeActive`) to draw the correct text in the first commit.
 *
 * `resizeBounds` — `geometry.bounds` from `resizeGeometry`, stored separately so
 * the render node can compute `contentOffsetX/Y` without reading the full geometry
 * object synchronously.
 */
export const distortDragState: {
  /** The layer id currently dragging a mesh handle/anchor, or null when idle.
   *  Per-layer scoping prevents sibling distort layers from rendering this
   *  layer's liveGeometry/previewPoints during a drag. */
  activeLayerId: string | null;
  /** The layer id currently being corner-resized. Same per-layer scoping as
   *  `activeLayerId` — without it every distort layer that re-renders during a
   *  sibling's resize would read this layer's `resizeGeometry`. */
  resizeLayerId: string | null;
  active: boolean;
  resizeActive: boolean;
  justDragged: boolean;
  previewPoints: DistortPoints | null;
  previewBounds: { width: number; height: number } | null;
  baseGeometry: TextGeometry | null;
  /** The layer id that produced `baseGeometry` (see waveDragState documentation). */
  baseGeometryLayerId: string | null;
  resizeGeometry: TextGeometry | null;
  resizeBounds: { x: number; y: number };
  /** The last corner-resize preview geometry + its layer, kept after `resizeGeometry`
   *  is consumed (buildFastPath nulls it) so a render in the release window can
   *  reproduce the final drag geometry instead of re-warping a stale layer. */
  lastResizeGeometry: TextGeometry | null;
  lastResizeLayerId: string | null;
  fastPathCallback: (() => void) | null;
  liveGeometry: TextGeometry | null;
  /** Called when `active` transitions to false. Used by `useReactiveWarpCache`
   *  to sync final bounds after a drag without a continuous rAF loop. */
  onDragEnd: (() => void) | null;
} = {
  activeLayerId: null,
  resizeLayerId: null,
  active: false,
  resizeActive: false,
  justDragged: false,
  previewPoints: null,
  previewBounds: null,
  baseGeometry: null,
  baseGeometryLayerId: null,
  resizeGeometry: null,
  resizeBounds: { x: 0, y: 0 },
  lastResizeGeometry: null,
  lastResizeLayerId: null,
  fastPathCallback: null,
  liveGeometry: null,
  onDragEnd: null,
};
