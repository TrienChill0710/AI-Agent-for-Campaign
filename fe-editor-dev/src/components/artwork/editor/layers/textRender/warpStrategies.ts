import type Konva from 'konva';
import type React from 'react';

import type { ArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/schema';
import { applyEnvelopeTextWarp } from '@makeit-pod/core/artwork/layers/text/warp/applyWarp';
import { circleDragState } from '@/lib/artwork/warpText/circle/circleDragState';
import { transformGeometryToCircle } from '@makeit-pod/core/artwork/layers/text/warp/engine/circle/circleGeometryTransform';
import { distortDragState } from '@/lib/artwork/warpText/distort/distortDragState';
import { transformGeometryToDistort } from '@makeit-pod/core/artwork/layers/text/warp/engine/distort/distortGeometryTransform';
import { CURVE_SEGMENTS_PREVIEW } from '@makeit-pod/core/artwork/layers/text/warp/engine/envelopeGeometryWarp';
import { scaleTextGeometry } from '@makeit-pod/core/artwork/layers/text/warp/engine/geometryUtils';
import { clampHeightScale } from '@makeit-pod/core/artwork/layers/text/warp/engine/wave/waveMath';
import { waveDragState } from '@/lib/artwork/warpText/wave/waveDragState';
import {
  transformGeometryToWave,
  transformGeometryToWaveDisplayKnots,
} from '@makeit-pod/core/artwork/layers/text/warp/engine/wave/waveGeometryTransform';
import {
  resolveWrapExtras,
  resolveWrapKnots,
  scaleWrapKnotsAmplitude,
} from '@makeit-pod/core/artwork/layers/text/warp/engine/wrap/wrapMath';
import { wrapDragState } from '@/lib/artwork/warpText/wrap/wrapDragState';
import { transformGeometryToWrap } from '@makeit-pod/core/artwork/layers/text/warp/engine/wrap/wrapGeometryTransform';
import { transformGeometryToShape } from '@makeit-pod/core/artwork/layers/text/warp/engine/wrap/shapeWarp';
import type {
  ArtworkTextCircleWarpPayload,
  ArtworkTextDistortWarpPayload,
  ArtworkTextWaveWarpPayload,
  ArtworkTextWrapWarpPayload,
} from '@makeit-pod/core/artwork/layers/text/warp/engine/types';
import type { TextGeometry } from '@makeit-pod/core/artwork/engines/text/types';

import type { BuiltinTextWarpType } from '@/components/artwork/editor/textWarps/textWarpUI';
import type { ArtworkTextWarpMeta } from './textRenderHelpers';
import { artworkTextWarps } from '@/lib/artwork/layerSet';

/** Shared context handed to every warp strategy. The hook builds this once and
 *  dispatches by `layer.warp.type`, so each strategy only reads the pieces it
 *  needs (e.g. circle ignores the drag paint-refs). */
export type WarpStrategyContext = {
  layer: ArtworkTextLayer;
  baseGeometryRef: React.RefObject<TextGeometry | null>;
  // Base text layout cached by layout inputs (text, font, letterSpacing...).
  // Circle's fast-path reads it to draw the REAL layout synchronously when the
  // (integer) font hasn't changed, instead of scaling a stale geometry.
  baseLayoutCacheRef: React.MutableRefObject<{ sig: string; baseGeometry: TextGeometry } | null>;
  baseLayoutSig: string;
  textShapeRef: React.RefObject<Konva.Shape | null>;
  runDragFastPath: (
    lastPaintRef: React.MutableRefObject<number>,
    geometry: TextGeometry,
    minIntervalMs?: number,
  ) => boolean;
  lastDistortDragPaintRef: React.MutableRefObject<number>;
  lastWaveDragPaintRef: React.MutableRefObject<number>;
  lastWrapDragPaintRef: React.MutableRefObject<number>;
};

/** Result of a warp's synchronous fast-path attempt.
 *  - `null`: this warp did not take the fast path; fall through to the async full render.
 *  - `drag-emit`: throttle via `runDragFastPath` (it emits warp meta + measure + setState).
 *  - `direct-emit`: the hook emits warp meta + measure + setState itself. `prevGuard`
 *    preserves the subtle difference between circle (direct setState) and the mesh
 *    resize paths (setState only when a previous render state exists). */
export type FastPathOutcome =
  | null
  | {
      mode: 'drag-emit';
      geometry: TextGeometry;
      paintRef: React.MutableRefObject<number>;
    }
  | {
      mode: 'direct-emit';
      geometry: TextGeometry;
      warpMeta: ArtworkTextWarpMeta;
      prevGuard: boolean;
    };

export type WarpStrategy = {
  /** Apply the warp transform to the base geometry, returning the warped geometry
   *  and warp meta. `baseMeta` is the default meta built from the base bounds; mesh
   *  warps spread it, circle replaces it. */
  applyWarp(
    base: TextGeometry,
    layer: ArtworkTextLayer,
    baseMeta: ArtworkTextWarpMeta,
  ): { geometry: TextGeometry; warpMeta: ArtworkTextWarpMeta };
  /** Try the synchronous drag/resize fast path. Returns null to defer to the full render. */
  buildFastPath(ctx: WarpStrategyContext): FastPathOutcome;
  /** Register the per-frame drag preview callback on the warp's drag state. Returns
   *  a cleanup that clears the callback. No-op for warps without live drag (none/circle). */
  registerFastPath(ctx: WarpStrategyContext): () => void;
  /** Whether a corner-resize is active for this warp (used to pick effectiveGeo). */
  isResizing(layer: ArtworkTextLayer): boolean;
  /** Pre-computed warped geometry for corner-resize, or null. */
  resizeGeometry(layer: ArtworkTextLayer): TextGeometry | null;
};

function previewBoundsOf(geometry: TextGeometry): { width: number; height: number } {
  return {
    width: Math.max(1, Math.ceil(geometry.bounds.width)),
    height: Math.max(1, Math.ceil(geometry.bounds.height)),
  };
}

/** Distort, wave and wrap envelopes: the base meta with the warped bounds origin. */
function applyMeshWarp(
  base: TextGeometry,
  layer: ArtworkTextLayer,
  baseMeta: ArtworkTextWarpMeta,
): { geometry: TextGeometry; warpMeta: ArtworkTextWarpMeta } {
  const { geometry } = applyEnvelopeTextWarp(artworkTextWarps, base, layer);
  return {
    geometry,
    warpMeta: { ...baseMeta, boundsX: geometry.bounds.x, boundsY: geometry.bounds.y },
  };
}

function zeroMeta(geometry: TextGeometry): ArtworkTextWarpMeta {
  return {
    textArcSpan: 0,
    naturalArcSpan: 0,
    arcMidOffset: 0,
    boundsX: geometry.bounds.x,
    boundsY: geometry.bounds.y,
  };
}

const noneStrategy: WarpStrategy = {
  applyWarp(base, _layer, baseMeta) {
    return { geometry: base, warpMeta: baseMeta };
  },
  buildFastPath() {
    return null;
  },
  registerFastPath() {
    return () => {};
  },
  isResizing() {
    return false;
  },
  resizeGeometry() {
    return null;
  },
};

const circleStrategy: WarpStrategy = {
  applyWarp(base, layer) {
    const { geometry, arc } = applyEnvelopeTextWarp(artworkTextWarps, base, layer);
    return {
      geometry,
      warpMeta: {
        textArcSpan: arc?.textArcSpan ?? 0,
        naturalArcSpan: arc?.naturalArcSpan ?? 0,
        arcMidOffset: arc?.arcMidOffset ?? 0,
        boundsX: geometry.bounds.x,
        boundsY: geometry.bounds.y,
      },
    };
  },
  buildFastPath(ctx) {
    if (!circleDragState.active) return null;
    // Draw the REAL cached base layout (no float scaling) + the cheap sync warp.
    // The font is rounded to an integer (getCircleWarpFontSize), so while the
    // frame holds the same size the base-layout cache hits and this path renders
    // the SAME geometry as the settle — sync, no lag, no drift. When the font
    // changes by 1px the cache misses → fall through to the async full render.
    const baseCached = ctx.baseLayoutCacheRef.current;
    if (!baseCached || baseCached.sig !== ctx.baseLayoutSig) return null;
    const payload = ctx.layer.warp.payload as ArtworkTextCircleWarpPayload;
    const result = transformGeometryToCircle(baseCached.baseGeometry, payload);
    return {
      mode: 'direct-emit',
      geometry: result.geometry,
      warpMeta: {
        textArcSpan: result.textArcSpan,
        naturalArcSpan: result.naturalArcSpan,
        arcMidOffset: result.arcMidOffset,
        boundsX: result.geometry.bounds.x,
        boundsY: result.geometry.bounds.y,
      },
      prevGuard: false,
    };
  },
  registerFastPath() {
    return () => {};
  },
  isResizing() {
    return false;
  },
  resizeGeometry() {
    return null;
  },
};

const distortStrategy: WarpStrategy = {
  applyWarp: applyMeshWarp,
  buildFastPath(ctx) {
    if (distortDragState.resizeActive && distortDragState.resizeLayerId === ctx.layer.id) {
      const preComputed = distortDragState.resizeGeometry;
      distortDragState.resizeGeometry = null;
      let geometry: TextGeometry;
      if (preComputed) {
        geometry = preComputed;
      } else {
        const lastDrag =
          distortDragState.lastResizeLayerId === ctx.layer.id
            ? distortDragState.lastResizeGeometry
            : null;
        if (lastDrag) {
          geometry = lastDrag;
        } else {
          const cached = ctx.baseGeometryRef.current;
          if (!cached) return null;
          const payload = ctx.layer.warp.payload as ArtworkTextDistortWarpPayload;
          geometry = transformGeometryToDistort(
            cached,
            payload,
            ctx.layer.width,
            ctx.layer.font.size,
            ctx.layer.layout.letterSpacing,
            ctx.layer.layout.align,
            CURVE_SEGMENTS_PREVIEW,
          ).geometry;
        }
      }
      return { mode: 'direct-emit', geometry, warpMeta: zeroMeta(geometry), prevGuard: true };
    }
    if (distortDragState.active && distortDragState.activeLayerId === ctx.layer.id) {
      // Return the geometry already computed by the rAF fast path callback
      // (stored in liveGeometry) instead of recomputing transformGeometryToDistort
      // a second time — which doubles the per-frame cost.
      const liveGeometry = distortDragState.liveGeometry;
      if (liveGeometry) {
        return { mode: 'drag-emit', geometry: liveGeometry, paintRef: ctx.lastDistortDragPaintRef };
      }
      return null;
    }
    return null;
  },
  registerFastPath(ctx) {
    let rafId = 0;
    distortDragState.fastPathCallback = () => {
      if (distortDragState.activeLayerId !== ctx.layer.id) return;
      if (rafId) return;
      rafId = requestAnimationFrame(() => {
        rafId = 0;
        const cached = ctx.baseGeometryRef.current;
        const previewPoints = distortDragState.previewPoints;
        if (!cached || !previewPoints) return;
        const geometry = transformGeometryToDistort(
          cached,
          previewPoints,
          ctx.layer.width,
          ctx.layer.font.size,
          ctx.layer.layout.letterSpacing,
          ctx.layer.layout.align,
          CURVE_SEGMENTS_PREVIEW,
        ).geometry;
        distortDragState.previewBounds = previewBoundsOf(geometry);
        distortDragState.liveGeometry = geometry;
        ctx.runDragFastPath(ctx.lastDistortDragPaintRef, geometry, 16);
        if (ctx.textShapeRef.current) ctx.textShapeRef.current.getLayer()?.batchDraw();
      });
    };
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      if (distortDragState.fastPathCallback !== null) distortDragState.fastPathCallback = null;
    };
  },
  isResizing(layer: ArtworkTextLayer) {
    return distortDragState.resizeActive && distortDragState.resizeLayerId === layer.id;
  },
  resizeGeometry() {
    return distortDragState.resizeGeometry;
  },
};

const waveStrategy: WarpStrategy = {
  applyWarp: applyMeshWarp,
  buildFastPath(ctx) {
    if (waveDragState.active && waveDragState.activeLayerId === ctx.layer.id) {
      const liveGeometry = waveDragState.liveGeometry;
      if (liveGeometry) {
        return { mode: 'drag-emit', geometry: liveGeometry, paintRef: ctx.lastWaveDragPaintRef };
      }
      return null;
    }
    if (waveDragState.resizeFontSize > 0 && waveDragState.resizeLayerId === ctx.layer.id) {
      const cached = ctx.baseGeometryRef.current;
      if (!cached) return null;
      const preComputed = waveDragState.resizeGeometry;
      waveDragState.resizeGeometry = null;
      let geometry: TextGeometry;
      if (preComputed) {
        geometry = preComputed;
      } else {
        const lastDrag =
          waveDragState.lastResizeLayerId === ctx.layer.id
            ? waveDragState.lastResizeGeometry
            : null;
        if (lastDrag) {
          geometry = lastDrag;
        } else {
          const wavePayload = ctx.layer.warp.payload as ArtworkTextWaveWarpPayload;
          const baseForWarp =
            ctx.layer.font.size !== waveDragState.resizeFontSize
              ? scaleTextGeometry(cached, ctx.layer.font.size / waveDragState.resizeFontSize)
              : cached;
          geometry = transformGeometryToWave(
            baseForWarp,
            wavePayload,
            ctx.layer.width,
            // LAYOUT font only — transformGeometryToWave layers heightScale onto the
            // knots/band itself; feeding font×hs squares it (preview taller/more
            // diagonal than the committed wave, flickering at commit).
            ctx.layer.font.size,
            ctx.layer.layout.letterSpacing,
            ctx.layer.layout.align,
          ).geometry;
        }
      }
      return { mode: 'direct-emit', geometry, warpMeta: zeroMeta(geometry), prevGuard: true };
    }
    return null;
  },
  registerFastPath(ctx) {
    let rafId = 0;
    waveDragState.fastPathCallback = () => {
      if (waveDragState.activeLayerId !== ctx.layer.id) return;
      if (rafId) return;
      rafId = requestAnimationFrame(() => {
        rafId = 0;
        const cached = ctx.baseGeometryRef.current;
        const previewKnots = waveDragState.previewKnots;
        if (!cached || !previewKnots) return;
        const wavePayload = ctx.layer.warp.payload as ArtworkTextWaveWarpPayload;
        const waveHeightScale = clampHeightScale(wavePayload.heightScale);
        const geometry = transformGeometryToWaveDisplayKnots(
          cached,
          previewKnots,
          ctx.layer.font.size * waveHeightScale,
          ctx.layer.layout.align,
          waveHeightScale,
          wavePayload.preset,
        ).geometry;
        waveDragState.previewBounds = previewBoundsOf(geometry);
        waveDragState.liveGeometry = geometry;
        ctx.runDragFastPath(ctx.lastWaveDragPaintRef, geometry, 16);
        if (ctx.textShapeRef.current) ctx.textShapeRef.current.getLayer()?.batchDraw();
      });
    };
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      if (waveDragState.fastPathCallback !== null) waveDragState.fastPathCallback = null;
    };
  },
  isResizing(layer: ArtworkTextLayer) {
    return waveDragState.resizeFontSize > 0 && waveDragState.resizeLayerId === layer.id;
  },
  resizeGeometry() {
    return waveDragState.resizeGeometry;
  },
};

const wrapStrategy: WarpStrategy = {
  // Uploaded custom shapes use the Area-Text path (useTextRenderPipeline.ensureGeometry),
  // not this envelope warp; applyWarp is only reached for preset and custom-knot wraps.
  applyWarp: applyMeshWarp,
  buildFastPath(ctx) {
    // Bounding-box resize (corner/edge handle): emit the geometry `resizeMesh`
    // already pre-computed synchronously (or fall back to a wrap from the layer's
    // own cached base). Without this branch wrap fell through to the async full
    // render, which every drag move cancels mid-await — the text stayed at the
    // pre-drag geometry while the frame (eager, sync) kept growing.
    if (wrapDragState.resizeActive && wrapDragState.resizeLayerId === ctx.layer.id) {
      const preComputed = wrapDragState.resizeGeometry;
      wrapDragState.resizeGeometry = null;
      let geometry: TextGeometry;
      if (preComputed) {
        geometry = preComputed;
      } else {
        const lastDrag =
          wrapDragState.lastResizeLayerId === ctx.layer.id
            ? wrapDragState.lastResizeGeometry
            : null;
        if (lastDrag) {
          geometry = lastDrag;
        } else {
          const cached = ctx.baseGeometryRef.current;
          if (!cached) return null;
          const payload = ctx.layer.warp.payload as ArtworkTextWrapWarpPayload;
          const wrapHeightScale = clampHeightScale(payload.heightScale);
          const knots = scaleWrapKnotsAmplitude(
            resolveWrapKnots(payload, ctx.layer.width, ctx.layer.font.size),
            wrapHeightScale,
          );
          geometry = transformGeometryToWrap(
            cached,
            knots,
            ctx.layer.width,
            ctx.layer.font.size * wrapHeightScale,
            ctx.layer.layout.letterSpacing,
            ctx.layer.layout.align,
            resolveWrapExtras(payload),
          ).geometry;
        }
      }
      return { mode: 'direct-emit', geometry, warpMeta: zeroMeta(geometry), prevGuard: true };
    }
    if (wrapDragState.active && wrapDragState.activeLayerId === ctx.layer.id) {
      const liveGeometry = wrapDragState.liveGeometry;
      if (liveGeometry) {
        return { mode: 'drag-emit', geometry: liveGeometry, paintRef: ctx.lastWrapDragPaintRef };
      }
      return null;
    }
    return null;
  },
  registerFastPath(ctx) {
    let rafId = 0;
    wrapDragState.fastPathCallback = () => {
      if (wrapDragState.activeLayerId !== ctx.layer.id) return;
      if (rafId) return;
      rafId = requestAnimationFrame(() => {
        rafId = 0;
        const payload = ctx.layer.warp.payload as ArtworkTextWrapWarpPayload;
        let geometry: TextGeometry | null = null;
        if (payload.uploadedShape?.outline && wrapDragState.previewOutline) {
          const cache = wrapDragState.areaLayoutCache;
          if (cache && cache.layerId === ctx.layer.id) {
            const wrapHeightScale = clampHeightScale(payload.heightScale);
            geometry = transformGeometryToShape(
              cache.baseGeometry,
              wrapDragState.previewOutline,
              ctx.layer.width,
              ctx.layer.height * wrapHeightScale,
              cache.align,
            ).geometry;
          }
        } else {
          const cached = ctx.baseGeometryRef.current;
          const previewKnots = wrapDragState.previewKnots;
          if (cached && previewKnots) {
            const wrapHeightScale = clampHeightScale(
              (ctx.layer.warp.payload as ArtworkTextWrapWarpPayload).heightScale,
            );
            geometry = transformGeometryToWrap(
              cached,
              previewKnots,
              ctx.layer.width,
              ctx.layer.font.size * wrapHeightScale,
              ctx.layer.layout.letterSpacing,
              ctx.layer.layout.align,
              wrapDragState.previewExtras ?? resolveWrapExtras(payload),
            ).geometry;
          }
        }
        if (!geometry) return;
        wrapDragState.previewBounds = previewBoundsOf(geometry);
        wrapDragState.liveGeometry = geometry;
        ctx.runDragFastPath(ctx.lastWrapDragPaintRef, geometry, 16);
        if (ctx.textShapeRef.current) ctx.textShapeRef.current.getLayer()?.batchDraw();
      });
    };
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      if (wrapDragState.fastPathCallback !== null) wrapDragState.fastPathCallback = null;
    };
  },
  isResizing(layer: ArtworkTextLayer) {
    return wrapDragState.resizeActive && wrapDragState.resizeLayerId === layer.id;
  },
  resizeGeometry() {
    return wrapDragState.resizeGeometry;
  },
};

/**
 * A warp plugin's text (a Special Text type from outside core): drawn through the warp's
 * own `apply`, with no drag fast path and no live resize preview.
 */
const pluginWarpStrategy: WarpStrategy = {
  applyWarp: applyMeshWarp,
  buildFastPath() {
    return null;
  },
  registerFastPath() {
    return () => {};
  },
  isResizing() {
    return false;
  },
  resizeGeometry() {
    return null;
  },
};

export const warpStrategies: Record<BuiltinTextWarpType | 'none', WarpStrategy> = {
  none: noneStrategy,
  circle: circleStrategy,
  distort: distortStrategy,
  wave: waveStrategy,
  wrap: wrapStrategy,
};

const isBuiltinTextWarpType = (type: string): type is BuiltinTextWarpType | 'none' =>
  Object.hasOwn(warpStrategies, type);

/** The strategy that draws a warp type: a built-in one's, else the warp plugin strategy. */
export function warpStrategyFor(type: ArtworkTextLayer['warp']['type']): WarpStrategy {
  return isBuiltinTextWarpType(type) ? warpStrategies[type] : pluginWarpStrategy;
}
