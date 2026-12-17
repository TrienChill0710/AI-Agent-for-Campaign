import type { ArtworkTextAlign, TextGeometry } from '@makeit-pod/core/artwork/engines/text/types';
import type {
  ArtworkTextWrapKnots,
  WrapExtraKnot,
  WrapOutlinePath,
} from '@makeit-pod/core/artwork/layers/text/warp/engine/types';

export type WrapAreaLayoutCache = {
  layerId: string;
  align: ArtworkTextAlign;
  baseGeometry: TextGeometry;
};

/**
 * Module-level state coordinating a wrap-warp anchor/handle drag OR corner resize
 * across components. Mirrors waveDragState / distortDragState.
 *
 * `active` — set while an anchor/handle is being dragged. ArtworkTextRenderNode reads
 * it to skip the expensive async layout pipeline and run only transformGeometryToWrap
 * during drag preview.
 *
 * `justDragged` — set when a drag ends. Suppresses the synthesized board click so
 * the layer stays selected and the wrap handles don't disappear.
 *
 * `previewKnots` — the latest display-space knots during a drag (preset built-in
 * path). WrapWarpHandles writes to this on every pointer move. ArtworkTextRenderNode
 * reads it in its fast path. Cleared on dragEnd after the commit callback fires.
 *
 * `previewExtras` — the latest display-space user-inserted edge knots during an
 * extra-knot drag. Same lifecycle as previewKnots.
 *
 * `previewOutline` — the latest dense outline during an on-demand-knot drag on an
 * uploaded custom shape (US-07D v1.4 AC12). WrapShapeOutlineHandles writes to this
 * on every pointer move; the wrap fast path reads it and re-lays-out the text inside
 * the deformed silhouette in real time.
 *
 * `resizeActive` — set while a selection-chrome CORNER HANDLE is being dragged
 * (corner resize). The render node reads from `resizeGeometry` when this is true.
 *
 * `baseGeometry` — the last un-warped base geometry from the render node. Set
 * whenever `baseGeometryRef` is updated. Used by `resizeMesh` to pre-compute the
 * warped geometry synchronously so the first commit draws correct text.
 *
 * `resizeGeometry` — pre-computed warped geometry set by `resizeMesh` during
 * a corner resize. The render node reads it in its `sceneFunc` (via
 * `wrapDragState.resizeActive`) to draw the correct text in the first commit.
 *
 * `resizeBounds` — `geometry.bounds` from `resizeGeometry`, stored separately so
 * the render node can compute `contentOffsetX/Y` without reading the full geometry.
 */
export const wrapDragState: {
  activeLayerId: string | null;
  /** The layer id currently being corner-resized. Per-layer scoping: without it
   *  every wrap layer that re-renders during a sibling's resize would read this
   *  layer's `resizeGeometry`. */
  resizeLayerId: string | null;
  active: boolean;
  justDragged: boolean;
  previewKnots: ArtworkTextWrapKnots | null;
  previewExtras: WrapExtraKnot[] | null;
  previewOutline: WrapOutlinePath | null;
  previewBounds: { width: number; height: number } | null;
  resizeActive: boolean;
  baseGeometry: TextGeometry | null;
  /** The layer id that produced `baseGeometry` (see waveDragState documentation). */
  baseGeometryLayerId: string | null;
  resizeGeometry: TextGeometry | null;
  resizeBounds: { x: number; y: number };
  lastResizeGeometry: TextGeometry | null;
  lastResizeLayerId: string | null;
  fastPathCallback: (() => void) | null;
  liveGeometry: TextGeometry | null;
  areaLayoutCache: WrapAreaLayoutCache | null;
  onDragEnd: (() => void) | null;
} = {
  activeLayerId: null,
  resizeLayerId: null,
  active: false,
  justDragged: false,
  previewKnots: null,
  previewExtras: null,
  previewOutline: null,
  previewBounds: null,
  resizeActive: false,
  baseGeometry: null,
  baseGeometryLayerId: null,
  resizeGeometry: null,
  resizeBounds: { x: 0, y: 0 },
  lastResizeGeometry: null,
  lastResizeLayerId: null,
  fastPathCallback: null,
  liveGeometry: null,
  areaLayoutCache: null,
  onDragEnd: null,
};
