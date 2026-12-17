'use client';

import { useCallback, useRef, type RefObject } from 'react';

import type { ArtworkTextResizeAnchor } from '@/components/artwork/editor/layers/text/ArtworkTextSelectionChrome';
import type {
  ArtworkTextDistortWarpPayload,
  ArtworkTextWaveWarpPayload,
  ArtworkTextWrapWarpPayload,
} from '@makeit-pod/core/artwork/layers/text/warp/engine/types';
import type { TextGeometry } from '@makeit-pod/core/artwork/engines/text/types';
import { distortDragState } from '@/lib/artwork/warpText/distort/distortDragState';
import { waveDragState } from '@/lib/artwork/warpText/wave/waveDragState';
import { wrapDragState } from '@/lib/artwork/warpText/wrap/wrapDragState';
import { transformGeometryToDistort } from '@makeit-pod/core/artwork/layers/text/warp/engine/distort/distortGeometryTransform';
import { transformGeometryToWave } from '@makeit-pod/core/artwork/layers/text/warp/engine/wave/waveGeometryTransform';
import { scaleTextGeometry } from '@makeit-pod/core/artwork/layers/text/warp/engine/geometryUtils';
import { transformGeometryToWrap } from '@makeit-pod/core/artwork/layers/text/warp/engine/wrap/wrapGeometryTransform';
import {
  getDistortPointsBottom,
  getDistortPointsLeft,
  getDistortPointsRight,
  getDistortPointsTop,
  scaleDistortPointsByRatio,
} from '@makeit-pod/core/artwork/layers/text/warp/engine/distort/distortEnvelope';
import {
  fitWrapHeightScale,
  resolveWrapExtras,
  resolveWrapKnots,
  scaleWrapKnotsAmplitude,
  scaleWrapPayloadByRatio,
} from '@makeit-pod/core/artwork/layers/text/warp/engine/wrap/wrapMath';
import {
  clampHeightScale as clampWaveHeightScale,
  clampHeightScale as clampWrapHeightScale,
  fitWaveHeightScale,
  scaleWavePayloadByRatio,
  type WaveScalePivot,
} from '@makeit-pod/core/artwork/layers/text/warp/engine/wave/waveMath';
import { transformGeometryToShape } from '@makeit-pod/core/artwork/layers/text/warp/engine/wrap/shapeWarp';
import type { ArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/schema';
import { setTextDragPreview } from '@/lib/artwork/warpText/textDragPreview';
import {
  meshBaseTextKeyWithoutSize,
  renderStateCache,
} from '@/components/artwork/editor/layers/textRender/textRenderHelpers';
import {
  TEXT_FRAME_PADDING_LEFT,
  TEXT_FRAME_PADDING_TOP,
} from '@makeit-pod/core/artwork/layers/text/textFrame';

type Size = { width: number; height: number };
type Coord = { x: number; y: number };

type UseMeshResizeArgs = {
  layer: ArtworkTextLayer;
  isDistortWarp: boolean;
  isWaveWarp: boolean;
  isWrapWarp: boolean;
  /** Live ink-bbox top-left of the warped geometry (frozen during a mesh resize). */
  warpBoundsRef: RefObject<Coord>;
  /** Live measured (warped ink) size of the layer. */
  measuredSizeRef: RefObject<Size>;
  /** Layer coordinate captured at transform start; mesh shifts are relative to it. */
  resizeStartPosRef: RefObject<Coord>;
  /** Eager bounds/size pushes so the frame tracks the text before the async render. */
  setWarpBounds: (bounds: Coord) => void;
  setMeasuredSize: (size: Size) => void;
};

/**
 * Owns the distort + wave + wrap (mesh-envelope) resize math, lifted out of
 * `ArtworkTextCanvasItem`.
 *
 * All warps share one model: scale the GEOMETRY, never the font, and re-derive
 * the scale from a START snapshot every move (not the already-mutated live
 * values) so the resize doesn't accumulate the one-frame lag of `warpBounds`,
 * which only updates after an async re-render.
 *
 * - `snapshotMeshStart()` — call on transform start to capture the payload, ink
 *   bbox and layer size at that moment.
 * - `resizeMesh(...)` — call on every resize move; returns `true` if it handled
 *   the move (the layer is a mesh warp handled by this hook) and `false`
 *   otherwise, so the caller can fall through to its non-mesh (box layout)
 *   resize path. A handled move is only previewed (`setTextDragPreview`): the
 *   caller writes it to the store on resize end (`flushTextDragPreview`).
 */
export function useMeshResize({
  layer,
  isDistortWarp,
  isWaveWarp,
  isWrapWarp,
  warpBoundsRef,
  measuredSizeRef,
  resizeStartPosRef,
  setWarpBounds,
  setMeasuredSize,
}: UseMeshResizeArgs) {
  const distortResizeStartRef = useRef<{
    payload: ArtworkTextDistortWarpPayload;
    measuredWidth: number;
    measuredHeight: number;
    /** Float painted ink at grab (the frame is ceil'd — needed for the flip pin). */
    inkWidth: number;
    inkHeight: number;
    warpBoundsX: number;
    warpBoundsY: number;
  } | null>(null);
  const waveResizeStartRef = useRef<{
    payload: ArtworkTextWaveWarpPayload;
    measuredWidth: number;
    measuredHeight: number;
    inkWidth: number;
    inkHeight: number;
    storedWidth: number;
    storedHeight: number;
    heightScale: number;
    fontSize: number;
    warpBoundsX: number;
    warpBoundsY: number;
  } | null>(null);
  const wrapResizeStartRef = useRef<{
    payload: ArtworkTextWrapWarpPayload;
    measuredWidth: number;
    measuredHeight: number;
    inkWidth: number;
    inkHeight: number;
    heightScale: number;
    warpBoundsX: number;
    warpBoundsY: number;
  } | null>(null);

  const snapshotMeshStart = useCallback(() => {
    // A new drag must not reuse the previous drag's commit base (the pipeline's
    // self-expiry gates would match on the same text/font before the first move).
    waveDragState.commitBase = null;
    distortDragState.lastResizeGeometry = null;
    distortDragState.lastResizeLayerId = null;
    waveDragState.lastResizeGeometry = null;
    waveDragState.lastResizeLayerId = null;
    wrapDragState.lastResizeGeometry = null;
    wrapDragState.lastResizeLayerId = null;
    // The last PAINTED ink bounds (float) — measuredSize is ceil'd, so it would
    // shift the flip mirror axis by up to 1px against the drawn ink.
    const painted = renderStateCache.get(`${layer.id}:${layer.warp.type}`)?.geometry.bounds;
    const inkWidth = Math.max(1, painted?.width ?? measuredSizeRef.current.width);
    const inkHeight = Math.max(1, painted?.height ?? measuredSizeRef.current.height);
    distortResizeStartRef.current = isDistortWarp
      ? {
          payload: layer.warp.payload as ArtworkTextDistortWarpPayload,
          measuredWidth: Math.max(1, measuredSizeRef.current.width),
          measuredHeight: Math.max(1, measuredSizeRef.current.height),
          inkWidth,
          inkHeight,
          warpBoundsX: warpBoundsRef.current.x,
          warpBoundsY: warpBoundsRef.current.y,
        }
      : null;
    waveResizeStartRef.current = isWaveWarp
      ? {
          payload: layer.warp.payload as ArtworkTextWaveWarpPayload,
          measuredWidth: Math.max(1, measuredSizeRef.current.width),
          measuredHeight: Math.max(1, measuredSizeRef.current.height),
          inkWidth,
          inkHeight,
          // The baseline (stored box) rebuilds from layer.width/layer.height, so
          // scaling it with the SAME factor as the font preserves the span/font
          // ratio (mesh == box invariant) — scaling from measured would drift it.
          storedWidth: Math.max(1, layer.width),
          storedHeight: Math.max(1, layer.height),
          heightScale: clampWaveHeightScale(
            (layer.warp.payload as ArtworkTextWaveWarpPayload).heightScale,
          ),
          fontSize: Math.max(1, layer.font.size),
          warpBoundsX: warpBoundsRef.current.x,
          warpBoundsY: warpBoundsRef.current.y,
        }
      : null;
    wrapResizeStartRef.current = isWrapWarp
      ? {
          payload: layer.warp.payload as ArtworkTextWrapWarpPayload,
          measuredWidth: Math.max(1, measuredSizeRef.current.width),
          measuredHeight: Math.max(1, measuredSizeRef.current.height),
          inkWidth,
          inkHeight,
          heightScale: clampWrapHeightScale(
            (layer.warp.payload as ArtworkTextWrapWarpPayload).heightScale,
          ),
          warpBoundsX: warpBoundsRef.current.x,
          warpBoundsY: warpBoundsRef.current.y,
        }
      : null;
  }, [
    isDistortWarp,
    isWaveWarp,
    isWrapWarp,
    layer.id,
    layer.font.size,
    layer.height,
    layer.width,
    layer.warp.payload,
    layer.warp.type,
    measuredSizeRef,
    warpBoundsRef,
  ]);

  const resizeMesh = useCallback(
    (contentWidth: number, contentHeight: number, anchor: ArtworkTextResizeAnchor): boolean => {
      if (isDistortWarp) {
        const start = distortResizeStartRef.current;
        if (!start) return true;

        const scale = blendUniformScale(
          contentWidth / start.measuredWidth,
          contentHeight / start.measuredHeight,
        );
        const scaleX = scale;
        const scaleY = scale;

        const pinRight = anchor.includes('left');
        const pinBottom = anchor.includes('top');
        const pivot = {
          x: pinRight ? ('right' as const) : ('left' as const),
          y: pinBottom ? ('bottom' as const) : ('top' as const),
        };

        const scaledWidth = Math.max(1, start.measuredWidth * scale);
        const scaledHeight = Math.max(1, start.measuredHeight * scale);

        const cornerX = pinRight
          ? getDistortPointsRight(start.payload)
          : getDistortPointsLeft(start.payload);
        const cornerY = pinBottom
          ? getDistortPointsBottom(start.payload)
          : getDistortPointsTop(start.payload);
        let newWarpBoundsX = cornerX + (start.warpBoundsX - cornerX) * scaleX;
        let newWarpBoundsY = cornerY + (start.warpBoundsY - cornerY) * scaleY;
        // Eager the RAW float ink (not ceil'd): the frame is measuredSize+pads, so
        // an integer-scaled measure (ceil(old)·s) makes the drawn ink creep by
        // frac·s against the pinned frame while dragging. The post-commit measure
        // still writes ceil(ink) — that only trims the chrome ≤1px on release.
        let newMeasuredWidth = scaledWidth;
        let newMeasuredHeight = scaledHeight;

        const newPayload = scaleDistortPointsByRatio(start.payload, scaleX, scaleY, pivot);
        const baseGeo =
          distortDragState.baseGeometryLayerId === layer.id ? distortDragState.baseGeometry : null;
        if (baseGeo) {
          const result = transformGeometryToDistort(
            baseGeo,
            newPayload,
            layer.width,
            layer.font.size,
            layer.layout.letterSpacing,
            layer.layout.align,
          );
          distortDragState.resizeGeometry = result.geometry;
          distortDragState.lastResizeGeometry = result.geometry;
          distortDragState.lastResizeLayerId = layer.id;
          distortDragState.resizeBounds = {
            x: result.geometry.bounds.x,
            y: result.geometry.bounds.y,
          };
          newWarpBoundsX = result.geometry.bounds.x;
          newWarpBoundsY = result.geometry.bounds.y;
          newMeasuredWidth = Math.max(1, result.geometry.bounds.width);
          newMeasuredHeight = Math.max(1, result.geometry.bounds.height);
        }

        const { shiftX: shiftLayerX, shiftY: shiftLayerY } = computeRotationShift({
          oldBoundsX: start.warpBoundsX,
          oldBoundsY: start.warpBoundsY,
          newBoundsX: newWarpBoundsX,
          newBoundsY: newWarpBoundsY,
          oldMeasuredW: start.measuredWidth,
          oldMeasuredH: start.measuredHeight,
          newMeasuredW: newMeasuredWidth,
          newMeasuredH: newMeasuredHeight,
          oldInkW: start.inkWidth,
          oldInkH: start.inkHeight,
          pinRight,
          pinBottom,
          rotationDeg: layer.rotation ?? 0,
          flipX: layer.transform.flipX,
          flipY: layer.transform.flipY,
        });

        setTextDragPreview(layer.id, {
          bounds: { width: scaledWidth, height: scaledHeight, rotation: layer.rotation },
          warp: { type: 'distort', payload: newPayload },
          position: {
            x: resizeStartPosRef.current.x + shiftLayerX,
            y: resizeStartPosRef.current.y + shiftLayerY,
          },
        });

        setWarpBounds({ x: newWarpBoundsX, y: newWarpBoundsY });
        setMeasuredSize({ width: newMeasuredWidth, height: newMeasuredHeight });
        return true;
      }

      if (isWaveWarp) {
        const start = waveResizeStartRef.current;
        if (!start) return true;

        const scale = blendUniformScale(
          contentWidth / Math.max(1, start.measuredWidth),
          contentHeight / Math.max(1, start.measuredHeight),
        );

        const newContentWidth = Math.max(1, start.measuredWidth * scale);
        const newContentHeight = Math.max(1, start.measuredHeight * scale);
        // Bounds scale from STORED (baseline span), not measured: the render
        // rebuilds the baseline from layer.width/layer.height, so storing measured×s
        // would shrink the span/font ratio per resize. Under a uniform scale this
        // equals the panel path (stored×s + font×s), keeping mesh == box (§8B).
        const newStoredWidth = Math.max(1, start.storedWidth * scale);
        const newStoredHeight = Math.max(1, start.storedHeight * scale);
        const newFontSize = Math.max(1, start.fontSize * scale);

        const pinRight = anchor.includes('left');
        const pinBottom = anchor.includes('top');
        const wavePivot: WaveScalePivot = {
          x: pinRight ? 'right' : 'left',
          y: pinBottom ? 'bottom' : 'top',
        };
        const scaledPayload = scaleWavePayloadByRatio(start.payload, scale, scale, wavePivot);
        // Derived heightScale (invariant §8B): for a uniform resize fit ≡ keeping
        // the old hs (natural scales with the font), but re-deriving self-corrects
        // any pre-existing drift. Custom knots stay carved out (free-form edit).
        const hasCustomKnots = Boolean(start.payload.customKnots);
        const newHeightScale = hasCustomKnots
          ? start.heightScale
          : fitWaveHeightScale(scaledPayload, newStoredWidth, newStoredHeight, newFontSize);

        const baseGeo =
          waveDragState.baseGeometryLayerId === layer.id ? waveDragState.baseGeometry : null;
        let actualBoundsX = start.warpBoundsX;
        let actualBoundsY = start.warpBoundsY;
        // RAW float ink, not ceil'd and not the integer-scaled estimate — see the
        // distort branch: the frame must track the drawn ink exactly while dragging.
        let actualMeasuredWidth = newContentWidth;
        let actualMeasuredHeight = newContentHeight;
        if (baseGeo) {
          const newPayload = {
            ...scaledPayload,
            heightScale: newHeightScale,
          } as ArtworkTextWaveWarpPayload;
          const scaledBase =
            newFontSize !== start.fontSize
              ? scaleTextGeometry(baseGeo, newFontSize / start.fontSize)
              : baseGeo;
          const result = transformGeometryToWave(
            scaledBase,
            newPayload,
            // Preview must warp against the POST-resize stored span, otherwise the
            // drag preview (baseline built on layer.width) diverges from the commit
            // render (baseline rebuilt on the new stored width) and snaps on drop.
            newStoredWidth,
            // fontSize is the LAYOUT font — NOT font×heightScale: transformGeometryToWave
            // already layers heightScale onto both the knots and the band internally,
            // so feeding font×hs would square it (amplitude ≈ F·hs²) and make the
            // preview tall/diagonal ("gần vuông + chéo"), snapping back at commit.
            newFontSize,
            layer.layout.letterSpacing,
            layer.layout.align,
          );
          waveDragState.resizeGeometry = result.geometry;
          waveDragState.lastResizeGeometry = result.geometry;
          waveDragState.lastResizeLayerId = layer.id;
          waveDragState.resizeBounds = {
            x: result.geometry.bounds.x,
            y: result.geometry.bounds.y,
          };
          actualBoundsX = result.geometry.bounds.x;
          actualBoundsY = result.geometry.bounds.y;
          actualMeasuredWidth = Math.max(1, result.geometry.bounds.width);
          actualMeasuredHeight = Math.max(1, result.geometry.bounds.height);
          // Pin the commit to the EXACT base this move warped: the post-commit full
          // render reuses it instead of re-laying out at the new font, so the commit
          // geometry reproduces the drag preview — no snap on release. Self-expiring:
          // the pipeline only accepts it while the tag still matches the layer.
          waveDragState.commitBase = {
            geometry: scaledBase,
            fontSize: newFontSize,
            textKey: meshBaseTextKeyWithoutSize(layer),
          };
        }

        const { shiftX: shiftLayerX, shiftY: shiftLayerY } = computeRotationShift({
          oldBoundsX: start.warpBoundsX,
          oldBoundsY: start.warpBoundsY,
          newBoundsX: actualBoundsX,
          newBoundsY: actualBoundsY,
          oldMeasuredW: start.measuredWidth,
          oldMeasuredH: start.measuredHeight,
          newMeasuredW: actualMeasuredWidth,
          newMeasuredH: actualMeasuredHeight,
          oldInkW: start.inkWidth,
          oldInkH: start.inkHeight,
          pinRight,
          pinBottom,
          rotationDeg: layer.rotation ?? 0,
          flipX: layer.transform.flipX,
          flipY: layer.transform.flipY,
          oldExtraShiftY: start.fontSize / 2,
          newExtraShiftY: newFontSize / 2,
        });

        setTextDragPreview(layer.id, {
          bounds: {
            width: newStoredWidth,
            height: newStoredHeight,
            rotation: layer.rotation,
          },
          font: { size: newFontSize },
          warp: {
            type: 'wave',
            payload: { ...scaledPayload, heightScale: newHeightScale },
          },
          position: {
            x: resizeStartPosRef.current.x + shiftLayerX,
            y: resizeStartPosRef.current.y + shiftLayerY,
          },
        });

        setWarpBounds({ x: actualBoundsX, y: actualBoundsY });
        setMeasuredSize({ width: actualMeasuredWidth, height: actualMeasuredHeight });
        return true;
      }

      if (isWrapWarp) {
        const start = wrapResizeStartRef.current;
        if (!start) return true;
        const scale = blendUniformScale(
          contentWidth / Math.max(1, start.measuredWidth),
          contentHeight / Math.max(1, start.measuredHeight),
        );
        const scaleX = scale;
        const scaleY = scale;
        const scaledWidth = Math.max(1, start.measuredWidth * scale);
        const scaledHeight = Math.max(1, start.measuredHeight * scale);

        const pinRight = anchor.includes('left');
        const pinBottom = anchor.includes('top');
        const basePayload =
          start.payload.customKnots || start.payload.uploadedShape
            ? scaleWrapPayloadByRatio(start.payload, scaleX, scaleY, { x: 'left', y: 'top' })
            : start.payload;
        // invariant §8B: built-in presets derive heightScale from the NEW box
        // (mirror wave's fitWaveHeightScale path) so the mesh envelope keeps
        // matching the box. Multiplying the old hs by scaleY would accumulate the
        // scale across drags and drift toward the 0.05–20 clamp — the text stops
        // growing while the box keeps growing ("height không cao lên nữa").
        // Uploaded shapes / custom knots stay carved out (free-form edits).
        const hasCustomKnots = Boolean(start.payload.customKnots);
        const newHeightScale =
          start.payload.uploadedShape || hasCustomKnots
            ? clampWrapHeightScale(start.heightScale)
            : fitWrapHeightScale(start.payload, scaledWidth, scaledHeight, layer.font.size);

        let newWarpBoundsX = start.warpBoundsX;
        let newWarpBoundsY = start.warpBoundsY * scaleY;
        // Ink box of the preview geometry — the frame must track the glyphs, not
        // the (taller) envelope box, or releasing the drag snaps the frame back to
        // the ink on the post-commit measure. Null → fall back to the scaled box.
        let previewInk: { width: number; height: number } | null = null;

        const baseGeo =
          wrapDragState.baseGeometryLayerId === layer.id ? wrapDragState.baseGeometry : null;
        if (baseGeo) {
          let preview: { geometry: TextGeometry };
          if (start.payload.uploadedShape?.outline && basePayload.uploadedShape?.outline) {
            // Uploaded shape with dense outline → use Coons patch warp
            // (same path as the full render) so resize geometry matches.
            preview = transformGeometryToShape(
              baseGeo,
              basePayload.uploadedShape.outline,
              scaledWidth,
              scaledHeight * newHeightScale,
              layer.layout.align,
            );
          } else {
            // Preset built-in → use 6-anchor envelope warp.
            const displayKnots = scaleWrapKnotsAmplitude(
              resolveWrapKnots(
                { ...basePayload, heightScale: start.heightScale },
                scaledWidth,
                layer.font.size,
              ),
              newHeightScale,
            );
            preview = transformGeometryToWrap(
              baseGeo,
              displayKnots,
              scaledWidth,
              layer.font.size * newHeightScale,
              layer.layout.letterSpacing,
              layer.layout.align,
              resolveWrapExtras({ ...basePayload, heightScale: newHeightScale }),
            );
          }
          wrapDragState.resizeGeometry = preview.geometry;
          wrapDragState.lastResizeGeometry = preview.geometry;
          wrapDragState.lastResizeLayerId = layer.id;
          wrapDragState.resizeBounds = {
            x: preview.geometry.bounds.x,
            y: preview.geometry.bounds.y,
          };
          newWarpBoundsX = preview.geometry.bounds.x;
          newWarpBoundsY = preview.geometry.bounds.y;
          // RAW float ink (see distort): the frame must equal the drawn ink while
          // dragging; the post-commit ceil only trims the chrome on release.
          previewInk = {
            width: Math.max(1, preview.geometry.bounds.width),
            height: Math.max(1, preview.geometry.bounds.height),
          };
        }
        const { shiftX: shiftLayerX, shiftY: shiftLayerY } = computeRotationShift({
          oldBoundsX: start.warpBoundsX,
          oldBoundsY: start.warpBoundsY,
          newBoundsX: newWarpBoundsX,
          newBoundsY: newWarpBoundsY,
          oldMeasuredW: start.measuredWidth,
          oldMeasuredH: start.measuredHeight,
          // Pin from the SAME float ink setMeasuredSize renders below — a mismatch
          // (e.g. the old integer-scaled box) leaves the corner short by ceil(s)−s.
          newMeasuredW: previewInk?.width ?? scaledWidth,
          newMeasuredH: previewInk?.height ?? scaledHeight,
          oldInkW: start.inkWidth,
          oldInkH: start.inkHeight,
          pinRight,
          pinBottom,
          rotationDeg: layer.rotation ?? 0,
          flipX: layer.transform.flipX,
          flipY: layer.transform.flipY,
        });

        setTextDragPreview(layer.id, {
          bounds: { width: scaledWidth, height: scaledHeight, rotation: layer.rotation },
          warp: {
            type: 'wrap',
            payload: { ...basePayload, heightScale: newHeightScale },
          },
          position: {
            x: resizeStartPosRef.current.x + shiftLayerX,
            y: resizeStartPosRef.current.y + shiftLayerY,
          },
        });

        setWarpBounds({ x: newWarpBoundsX, y: newWarpBoundsY });
        setMeasuredSize(previewInk ?? { width: scaledWidth, height: scaledHeight });
        return true;
      }

      return false;
    },
    [
      isDistortWarp,
      isWaveWarp,
      isWrapWarp,
      layer,
      resizeStartPosRef,
      setMeasuredSize,
      setWarpBounds,
    ],
  );

  return { snapshotMeshStart, resizeMesh };
}

/**
 * Uniform mesh scale that follows the pointer smoothly. A corner resize cannot
 * stretch a mesh warp non-uniformly (the payload scales as a whole), so the old
 * dominant-|delta| selection snapped `scale` between the two raw ratios the
 * moment they crossed on a diagonal drag — the text visibly stepped mid-drag.
 * The weighted geometric blend keeps the dominant feel (≈ rawScaleX on a
 * horizontal drag, ≈ rawScaleY on a vertical one) and only mixes near the tie —
 * a continuous function of the pointer, so no steps.
 */
function blendUniformScale(rawScaleX: number, rawScaleY: number): number {
  // Equal ratios (the common corner drag) must stay EXACT: pow(a, ½)·pow(a, ½)
  // drifts to a + 4e-16 and breaks legacy expectations.
  if (rawScaleX === rawScaleY) return rawScaleX;
  const dX = rawScaleX - 1;
  const dY = rawScaleY - 1;
  const tie = Math.abs(dX) + Math.abs(dY);
  const w = tie === 0 ? 0 : (Math.abs(dX) - Math.abs(dY)) / tie;
  const a = (1 + w) / 2;
  const b = (1 - w) / 2;
  return rawScaleX ** a * rawScaleY ** b;
}

type RotationShiftArgs = {
  oldBoundsX: number;
  oldBoundsY: number;
  newBoundsX: number;
  newBoundsY: number;
  /** Frame measured size (ceil'd chrome) before/after the move. */
  oldMeasuredW: number;
  oldMeasuredH: number;
  newMeasuredW: number;
  newMeasuredH: number;
  /** Float painted ink at grab — the frame-measured size at grab is ceil'd, so
   *  using it as the ink would shift the flip mirror axis by up to 1px. */
  oldInkW: number;
  oldInkH: number;
  pinRight: boolean;
  pinBottom: boolean;
  rotationDeg: number;
  flipX: boolean;
  flipY: boolean;
  oldExtraShiftY?: number;
  newExtraShiftY?: number;
};

/**
 * Board-space shift of layer.x/y that keeps the pinned VISUAL ink corner fixed
 * in world space while the mesh resizes.
 *
 * World model (ArtworkLayerFrame + ArtworkTextRenderNode): the frame sits at
 * (layer − pad + bounds, + font/2) with size measured+2·pad, is rotated about
 * its center, and its glyphs are mirrored about the center when flipped. The
 * pinned corner is the material ink corner the user sees pinned: the geometry
 * edge flips to the opposite side under flipX/flipY (XOR rule), and its
 * pre-mirror local offset from the frame center is mirrored by the same flip.
 */
function computeRotationShift({
  oldBoundsX,
  oldBoundsY,
  newBoundsX,
  newBoundsY,
  oldMeasuredW,
  oldMeasuredH,
  newMeasuredW,
  newMeasuredH,
  oldInkW,
  oldInkH,
  pinRight,
  pinBottom,
  rotationDeg,
  flipX,
  flipY,
  oldExtraShiftY = 0,
  newExtraShiftY = 0,
}: RotationShiftArgs): { shiftX: number; shiftY: number } {
  const theta = (rotationDeg * Math.PI) / 180;
  const cosT = Math.cos(theta);
  const sinT = Math.sin(theta);
  const sfx = flipX ? -1 : 1;
  const sfy = flipY ? -1 : 1;
  const oldFrameW = oldMeasuredW + 2 * TEXT_FRAME_PADDING_LEFT;
  const oldFrameH = oldMeasuredH + 2 * TEXT_FRAME_PADDING_TOP;
  const newFrameW = newMeasuredW + 2 * TEXT_FRAME_PADDING_LEFT;
  const newFrameH = newMeasuredH + 2 * TEXT_FRAME_PADDING_TOP;
  // Frame-local pre-mirror position of the pinned material ink corner: the
  // visual pin side maps to the opposite geometry edge under a flip.
  const pinMaterialRight = pinRight !== flipX;
  const pinMaterialBottom = pinBottom !== flipY;
  const oldLocalX = TEXT_FRAME_PADDING_LEFT + (pinMaterialRight ? oldInkW : 0);
  const newLocalX = TEXT_FRAME_PADDING_LEFT + (pinMaterialRight ? newMeasuredW : 0);
  const oldLocalY = TEXT_FRAME_PADDING_TOP + (pinMaterialBottom ? oldInkH : 0);
  const newLocalY = TEXT_FRAME_PADDING_TOP + (pinMaterialBottom ? newMeasuredH : 0);
  // Offset of that corner from the frame center; a flip mirrors it about center.
  const deltaUx = sfx * (oldLocalX - oldFrameW / 2) - sfx * (newLocalX - newFrameW / 2);
  const deltaUy = sfy * (oldLocalY - oldFrameH / 2) - sfy * (newLocalY - newFrameH / 2);
  const shiftX =
    oldBoundsX - newBoundsX + (oldFrameW - newFrameW) / 2 + cosT * deltaUx - sinT * deltaUy;
  const shiftY =
    oldBoundsY -
    newBoundsY +
    oldExtraShiftY -
    newExtraShiftY +
    (oldFrameH - newFrameH) / 2 +
    sinT * deltaUx +
    cosT * deltaUy;
  return { shiftX, shiftY };
}
