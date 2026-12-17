'use client';

import type {
  ArtworkTextCircleWarpPayload,
  ArtworkTextDistortWarpPayload,
  ArtworkTextWaveWarpPayload,
  ArtworkTextWrapWarpPayload,
} from '@makeit-pod/core/artwork/layers/text/warp/engine/types';
import { getTextLayerFramePadding } from '@makeit-pod/core/artwork/layers/text/textFrame';
import { isAutoHeightText } from '@makeit-pod/core/artwork/layers/text/textLayoutMode';
import type { ArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/schema';
import { TEXT_SELECTION_HANDLE_MARGIN } from '@/constants/artworkEditor.constants';

import { distortDragState } from '@/lib/artwork/warpText/distort/distortDragState';
import { waveDragState } from '@/lib/artwork/warpText/wave/waveDragState';
import { wrapDragState } from '@/lib/artwork/warpText/wrap/wrapDragState';
import { artworkTextWarps } from '@/lib/artwork/layerSet';

export { TEXT_SELECTION_HANDLE_MARGIN };

/**
 * Ink bounds of the geometry the render node is DRAWING during a mesh corner-resize
 * (the same `resizeBounds` that feed `getEffectiveBounds` → glyphs' contentOffset).
 * Null when no mesh corner-resize is running for `layer`.
 *
 * The frame must pin from THIS source mid-drag: `warpBounds`/`measuredSize` (React
 * state) land a render after the synchronous glyph draw, so on the tick where the
 * position has updated but the size hasn't, the frame renders a stale size at a new
 * position and the pinned corner visibly jumps ("frame nhảy, chữ đứng yên").
 */
function getLiveMeshResizeInk(layer: ArtworkTextLayer): {
  boundsX: number;
  boundsY: number;
  width: number;
  height: number;
} | null {
  if (
    layer.warp.type === 'distort' &&
    distortDragState.resizeActive &&
    distortDragState.resizeLayerId === layer.id &&
    distortDragState.resizeGeometry
  ) {
    return {
      boundsX: distortDragState.resizeBounds.x,
      boundsY: distortDragState.resizeBounds.y,
      width: distortDragState.resizeGeometry.bounds.width,
      height: distortDragState.resizeGeometry.bounds.height,
    };
  }
  if (
    layer.warp.type === 'wave' &&
    waveDragState.resizeFontSize > 0 &&
    waveDragState.resizeLayerId === layer.id &&
    waveDragState.resizeGeometry
  ) {
    return {
      boundsX: waveDragState.resizeBounds.x,
      boundsY: waveDragState.resizeBounds.y,
      width: waveDragState.resizeGeometry.bounds.width,
      height: waveDragState.resizeGeometry.bounds.height,
    };
  }
  if (
    layer.warp.type === 'wrap' &&
    wrapDragState.resizeActive &&
    wrapDragState.resizeLayerId === layer.id &&
    wrapDragState.resizeGeometry
  ) {
    return {
      boundsX: wrapDragState.resizeBounds.x,
      boundsY: wrapDragState.resizeBounds.y,
      width: wrapDragState.resizeGeometry.bounds.width,
      height: wrapDragState.resizeGeometry.bounds.height,
    };
  }
  return null;
}

type Params = {
  layer: ArtworkTextLayer;
  isEditing: boolean;
  /** Live plain-text measure of a mesh layer while editing (frame follows the typed text). */
  distortEditSize?: { width: number; height: number } | null;
  /** Latest measured (warped) content size from the render node. */
  measuredSize: { width: number; height: number };
  /** Latest warp ink-bounds origin reported by the render node. */
  warpBounds: { x: number; y: number };
  isMeasureStale?: boolean;
};

export type ArtworkTextFrameGeometry = {
  // warp-kind flags (also consumed by drag / resize / render-flag logic)
  isCircleWarp: boolean;
  isDistortWarp: boolean;
  isWaveWarp: boolean;
  isWrapWarp: boolean;
  isMeshWarp: boolean;
  /** Framed around its measured ink: the built-in envelopes and envelope warp plugins. */
  isEnvelopeFrame: boolean;
  /** A mesh layer in 'normal' (non-transform) mode, or any non-circle/non-mesh layer. */
  supportsBoxChrome: boolean;
  // per-side frame padding (circle grows symmetrically; others use the box paddings)
  padLeft: number;
  padRight: number;
  padTop: number;
  padBottom: number;
  // frame box (board-local) and the mesh counter-shift
  frameX: number;
  frameY: number;
  frameWidth: number;
  frameHeight: number;
  frameShiftX: number;
  frameShiftY: number;
};

/**
 * Pure frame geometry for a text canvas item: which warp model is active, the per-side frame
 * padding, the frame box, and the mesh frame-shift. Extracted from ArtworkTextCanvasItem so the
 * size/position math (the part the warped frame relies on) is isolated and testable. No refs, no
 * store, no effects — derives entirely from the layer plus the live measure/bounds.
 */
export function useArtworkTextFrameGeometry({
  layer,
  isEditing,
  distortEditSize,
  measuredSize,
  warpBounds,
  isMeasureStale = false,
}: Params): ArtworkTextFrameGeometry {
  const isCircleWarp = layer.warp.type === 'circle';
  const isDistortWarp = layer.warp.type === 'distort';
  const isWaveWarp = layer.warp.type === 'wave';
  const isWrapWarp = layer.warp.type === 'wrap';
  // Distort + Wave + Wrap share the envelope/mesh frame model: warped-bounds-driven frame,
  // frameShift counter-offset, measuredSize as the source of size, and a transform
  // (Adjust Handle) mode that hides the box chrome.
  const isMeshWarp = isDistortWarp || isWaveWarp || isWrapWarp;
  const meshWarpMode = isMeshWarp
    ? ((
        layer.warp.payload as
          | ArtworkTextDistortWarpPayload
          | ArtworkTextWaveWarpPayload
          | ArtworkTextWrapWarpPayload
      )?.mode ?? 'normal')
    : 'normal';
  const supportsBoxChrome = !isCircleWarp && (!isMeshWarp || meshWarpMode === 'normal');
  // A warp plugin is framed by its definition's frame model: an envelope frame like the
  // built-in envelopes (measured ink, shifted so the geometry origin stays at
  // (x, y + font / 2), as core bakes it), a payload frame by the box its payload defines.
  const pluginWarp =
    layer.warp.type !== 'none' && !isCircleWarp && !isMeshWarp
      ? artworkTextWarps.get(layer.warp.type)
      : undefined;
  const isEnvelopeFrame = isMeshWarp || !!pluginWarp?.envelopeBounds;
  const payloadFrame = pluginWarp?.frameSize?.(layer.warp.payload as never) ?? null;

  // 'Align text outside arc' (verticalAlign 'top') pushes glyphs radially OUTSIDE
  // the circle, so they spill past the box. The text can sit anywhere on the circle
  // (and rotates), so grow the frame uniformly on all sides — symmetric padding also
  // keeps the dashed circle centered and the rotation pivot on the circle center.
  // Center/bottom keep glyphs on/inside the arc, so the original frame is enough.
  const {
    left: padLeft,
    right: padRight,
    top: padTop,
    bottom: padBottom,
  } = getTextLayerFramePadding(artworkTextWarps, layer);

  // Distort warp: always use the measured (warped) bounds so the hit-area expands
  // with the visible text. While editing, the warped render is unmounted (a plain
  // textarea is shown), so the frame follows the live plain-text measure instead,
  // letting it extend as the user types. On commit the mesh is rescaled to that
  // width so the warped frame lands at the same size — no jump, synced everywhere.
  const distortFrameSize = isEditing && isEnvelopeFrame ? distortEditSize : null;
  // Circle warp: the frame IS the ellipse box (2·radius × 2·radiusY), read straight
  // from the payload so W/H edits resize it synchronously (not via measuredSize).
  const circlePayload = isCircleWarp ? (layer.warp.payload as ArtworkTextCircleWarpPayload) : null;
  // While a mesh corner-resize is running, the glyphs are placed from the LIVE
  // warped geometry (`getEffectiveBounds` → resizeBounds). Pin the frame from the
  // same source — the React-state warpBounds/measuredSize land a render later and
  // a stale-size-at-new-position frame makes the pinned corner jump.
  const liveInk = isMeshWarp && !isEditing ? getLiveMeshResizeInk(layer) : null;
  const meshMeasuredSize = liveInk
    ? { width: Math.max(1, liveInk.width), height: Math.max(1, liveInk.height) }
    : measuredSize;
  const meshWarpBounds = liveInk ? { x: liveInk.boundsX, y: liveInk.boundsY } : warpBounds;
  // Resolve the content size driving the frame:
  //  - circle: the frame IS the ellipse box (2·radius × 2·radiusY), read from the payload.
  //  - mesh warp: measured warped ink size (or live edit size while typing).
  //  - fit-width: only H follows the measure; W is user-controlled (layer.width).
  //  - scale-text: both axes user-controlled (layer.width/height).
  const textWidth = circlePayload
    ? Math.max(1, circlePayload.radius * 2)
    : payloadFrame
      ? Math.max(1, payloadFrame.width)
      : isEnvelopeFrame
        ? (distortFrameSize?.width ?? meshMeasuredSize.width)
        : Math.max(1, layer.width);
  const textHeight = circlePayload
    ? Math.max(1, (circlePayload.radiusY ?? circlePayload.radius) * 2)
    : payloadFrame
      ? Math.max(1, payloadFrame.height)
      : isEnvelopeFrame
        ? (distortFrameSize?.height ?? meshMeasuredSize.height)
        : isAutoHeightText(layer) && !isMeasureStale
          ? measuredSize.height
          : Math.max(1, layer.height);
  const frameWidth = textWidth + padLeft + padRight;
  const frameHeight = textHeight + padTop + padBottom;

  // Distort warp: shift the frame so the SUM `frameY + contentOffsetY` stays
  // constant as the user drags handles.
  //
  // Inside ArtworkTextRenderNode, glyphs render at `contentOffsetY = padTop - bounds.y`.
  // Without the counter-shift, when bounds.y changes, the auto-recenter would
  // move ALL glyphs (including non-dragged ones) by the bounds delta.
  //
  // By shifting frameY by `(bounds.y - defaultBoundsY)`, the sum becomes
  // `layer.yCoordinate - defaultBoundsY` — constant — so each glyph's stage
  // position depends ONLY on its own warped Y.  Combined with the dynamic
  // `frameHeight = bounds.height + padding` (via measuredSize), the hit-area
  // Rect at Group local (0,0) covers the warped text exactly.
  //
  // Flip is applied by the render node's Group (scaleX/scaleY = ±1) about the
  // FRAME center. With symmetric padding (padLeft == padRight, padTop == padBottom)
  // and frameShift = raw (no flip compensation), the ink center sits at the frame
  // center plus `bounds.x`; a flip mirrors the ink about the frame center and
  // shifts it by `2*bounds.x`. The previous `2*padLeft - raw` flip compensation
  // made that shift WORSE (≈ 2*padLeft when bounds ≈ 0) — a heavy jump reported
  // on distort/wave/wrap. Removing it keeps the shift bounded by the ink offset
  // (`bounds.x`), which is 0 for the default envelope and only grows while the
  // user drags a handle, so a fresh layer never jumps on flip.
  const MESH_DEFAULT_BOUNDS_X = 0;
  const meshDefaultBoundsY = -layer.font.size / 2;
  const frameShiftX = isEnvelopeFrame ? meshWarpBounds.x - MESH_DEFAULT_BOUNDS_X : 0;
  const frameShiftY = isEnvelopeFrame ? meshWarpBounds.y - meshDefaultBoundsY : 0;
  const frameX = layer.xCoordinate - padLeft + frameShiftX;
  const frameY = layer.yCoordinate - padTop + frameShiftY;

  return {
    isCircleWarp,
    isDistortWarp,
    isWaveWarp,
    isWrapWarp,
    isMeshWarp,
    isEnvelopeFrame,
    supportsBoxChrome,
    padLeft,
    padRight,
    padTop,
    padBottom,
    frameX,
    frameY,
    frameWidth,
    frameHeight,
    frameShiftX,
    frameShiftY,
  };
}
