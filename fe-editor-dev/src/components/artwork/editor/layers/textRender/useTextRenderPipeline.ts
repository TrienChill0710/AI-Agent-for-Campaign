'use client';

import type React from 'react';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type Konva from 'konva';

import type { ArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/schema';
import type { ArtworkTextWrapWarpPayload } from '@makeit-pod/core/artwork/layers/text/warp/engine/types';
import type { TextGeometry } from '@makeit-pod/core/artwork/engines/text/types';
import {
  isScaleTextBox,
  textLayerMinFontSize,
} from '@makeit-pod/core/artwork/layers/text/textLayoutMode';
import { buildTextGeometry } from '@makeit-pod/core/artwork/engines/text/toPath';
import { buildTextMask } from '@makeit-pod/core/artwork/engines/text/mask';
import { distortDragState } from '@/lib/artwork/warpText/distort/distortDragState';
import { waveDragState } from '@/lib/artwork/warpText/wave/waveDragState';
import { textBaseGeometryCache } from '@/lib/artwork/textMeasurements';
import { wrapDragState } from '@/lib/artwork/warpText/wrap/wrapDragState';
import { clearMeshWarpMeasure, setMeshWarpMeasure } from '@/lib/artwork/warpText/meshWarpMeasure';
import { withTextAffixes } from '@makeit-pod/core/artwork/layers/text/textAffix';
import { warpTextIntoShape } from '@makeit-pod/core/artwork/layers/text/warp/applyWarp';
import { fontEngine as FONT_ENGINE } from '@/lib/artwork/textEngine/fonts/fontEngine';
import { useFontRegistryStore } from '@/stores/artwork/fontRegistryStore';
import type { TextEffectLayers } from '@/lib/artwork/textEngine/render/renderEffectLayers';
import { renderEffectLayers } from '@/lib/artwork/textEngine/render/renderEffectLayers';
import { getEffectScale } from '@/lib/artwork/textEngine/utils/canvas';
import { textResizeDragState } from '@/lib/artwork/textResizeDragState';
import { getTextEffectPreview } from '@/lib/artwork/textEffectPreview';
import { isAnyDragActive } from '@/components/artwork/editor/layers/text/artworkTextWarpHelpers';

import {
  effectParamSigs,
  getDragLiveGeo,
  isAnyTextDragActive,
  getEffectiveBounds,
  hasUploadedShapeOutline,
  meshBaseTextKeyWithoutSize,
  type ArtworkTextRenderMetrics,
  type ArtworkTextWarpMeta,
  type GeometryCacheEntry,
  type RenderState,
  EFFECTS_SETTLE_MS,
  RESIZE_REPAINT_INTERVAL_MS,
  SHADOW_PREVIEW_EFFECT_SCALE,
  renderStateCache,
} from './textRenderHelpers';
import {
  measuredContentHeight,
  measuredContentWidth,
} from '@makeit-pod/core/artwork/layers/text/contentBox';
import { warpStrategyFor, type WarpStrategyContext } from './warpStrategies';
import { artworkTextWarps } from '@/lib/artwork/layerSet';

export type TextRenderPipelineInput = {
  layer: ArtworkTextLayer;
  renderNonce: number;
  zoom?: number;
  boundsOverride?: { x: number; y: number };
  scaleTextSizingText?: string;
  onMeasure: (metrics: ArtworkTextRenderMetrics) => void;
  onWarpMeta?: (meta: ArtworkTextWarpMeta) => void;
  onDragFrame?: (payload: {
    meta: ArtworkTextWarpMeta;
    metrics: ArtworkTextRenderMetrics;
    geometry: TextGeometry;
  }) => void;
};

export type TextRenderPipelineOutput = {
  renderState: RenderState | null;
  effectiveGeo: TextGeometry;
  effectiveBounds: { x: number; y: number };
  textShapeRef: React.RefObject<Konva.Shape | null>;
  effectScale: number;
  isPlainText: boolean;
};

const MESH_WARP_TYPES = new Set<ArtworkTextLayer['warp']['type']>(['distort', 'wave', 'wrap']);

/** What a mesh warp's base layout is built from (the layout signature without the box). */
const meshBaseTextKey = (layer: ArtworkTextLayer) =>
  [
    layer.content.text,
    layer.font.family,
    layer.font.weight,
    layer.font.size,
    layer.layout.letterSpacing,
    layer.layout.lineHeight,
    layer.layout.mode,
    layer.layout.align,
    layer.layout.minSize,
    layer.layout.maxSize,
  ].join('|');

// Shared empty-effects object: hiding shadow/stroke/pattern canvases during a transform
// drag uses this instead of allocating a fresh `{}` on every drag frame.
const EMPTY_EFFECTS: TextEffectLayers = {
  shadowCanvas: null,
  shadowForegroundCanvas: null,
  strokeCanvas: null,
  patternCanvas: null,
};

export function useTextRenderPipeline(input: TextRenderPipelineInput): TextRenderPipelineOutput {
  const {
    layer,
    renderNonce,
    zoom = 1,
    boundsOverride,
    scaleTextSizingText,
    onMeasure,
    onWarpMeta,
    onDragFrame,
  } = input;

  const [renderState, setRenderState] = useState<RenderState | null>(() => {
    const layerKey = `${layer.id}:${layer.warp.type}`;
    return renderStateCache.get(layerKey) ?? null;
  });
  const renderStateRef = useRef(renderState);
  renderStateRef.current = renderState;
  const renderStateCacheKey = `${layer.id}:${layer.warp.type}`;
  useEffect(() => {
    if (renderState) renderStateCache.set(renderStateCacheKey, renderState);
  }, [renderState, renderStateCacheKey]);

  const latestMeasureRef = useRef<string>('');
  const latestWarpMetaRef = useRef<string>('');
  const lastLayoutSigRef = useRef<string>('');
  const fontEntry = useFontRegistryStore((state) => state.entries[layer.font.family]);
  const fontRevisionRef = useRef({ entry: fontEntry, revision: 0 });
  if (fontRevisionRef.current.entry !== fontEntry) {
    fontRevisionRef.current = { entry: fontEntry, revision: fontRevisionRef.current.revision + 1 };
  }
  const fontRevision = fontRevisionRef.current.revision;
  const prevRenderNonceRef = useRef<number>(renderNonce);
  if (prevRenderNonceRef.current !== renderNonce) {
    prevRenderNonceRef.current = renderNonce;
    latestMeasureRef.current = '';
    latestWarpMetaRef.current = '';
  }
  // A new mesh warp is measured again even when its size is unchanged (an equal payload,
  // a knot stopped at a limit): the canvas item waits for the measure of the current warp
  // before syncing its box and using up the drag's sync (`useFitLayoutSync`).
  const prevWarpRef = useRef(layer.warp);
  if (prevWarpRef.current !== layer.warp) {
    prevWarpRef.current = layer.warp;
    if (MESH_WARP_TYPES.has(layer.warp.type)) latestMeasureRef.current = '';
  }
  const baseGeometryRef = useRef<TextGeometry | null>(null);
  const meshWarpMeasureRef = useRef<Parameters<typeof setMeshWarpMeasure>[1] | null>(null);
  useEffect(() => () => clearMeshWarpMeasure(layer.id, meshWarpMeasureRef.current), [layer.id]);
  const lastResizePaintRef = useRef<number>(0);
  const geometryCacheRef = useRef<GeometryCacheEntry | null>(null);
  const baseLayoutCacheRef = useRef<{ sig: string; baseGeometry: TextGeometry } | null>(null);
  const effectsCacheRef = useRef<{
    sig: string;
    geometrySig: string;
    params: ReturnType<typeof effectParamSigs>;
    effects: TextEffectLayers;
  } | null>(null);
  const effectsTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fullRenderTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const textShapeRef = useRef<Konva.Shape | null>(null);
  const effectScale = getEffectScale(zoom);

  // Per-warp drag-paint throttle refs. Only one is active at a time per warp type;
  // kept as a flat trio to avoid allocating an object on every render.
  const lastDistortDragPaintRef = useRef<number>(0);
  const lastWaveDragPaintRef = useRef<number>(0);
  const lastWrapDragPaintRef = useRef<number>(0);

  const strategy = warpStrategyFor(layer.warp.type);

  const emitWarpMeta = useCallback(
    (meta: ArtworkTextWarpMeta) => {
      const key = `${meta.textArcSpan}:${meta.naturalArcSpan}:${meta.arcMidOffset}:${meta.boundsX}:${meta.boundsY}`;
      if (latestWarpMetaRef.current !== key) {
        latestWarpMetaRef.current = key;
        onWarpMeta?.(meta);
      }
    },
    [onWarpMeta],
  );

  const emitMeasure = useCallback(
    (geometry: TextGeometry, isPlainText: boolean) => {
      const nextMetrics = {
        contentWidth: measuredContentWidth(geometry, isPlainText),
        contentHeight: measuredContentHeight(geometry, isPlainText),
      };
      const key = `${nextMetrics.contentWidth}:${nextMetrics.contentHeight}`;
      if (latestMeasureRef.current !== key) {
        latestMeasureRef.current = key;
        onMeasure(nextMetrics);
      }
    },
    [onMeasure],
  );

  const runDragFastPath = useCallback(
    (
      lastPaintRef: React.MutableRefObject<number>,
      geometry: TextGeometry,
      minIntervalMs = 32,
    ): boolean => {
      const now = performance.now();
      if (now - lastPaintRef.current < minIntervalMs) return true;
      lastPaintRef.current = now;

      const meta: ArtworkTextWarpMeta = {
        textArcSpan: 0,
        naturalArcSpan: 0,
        arcMidOffset: 0,
        boundsX: geometry.bounds.x,
        boundsY: geometry.bounds.y,
      };
      const metrics: ArtworkTextRenderMetrics = {
        contentWidth: measuredContentWidth(geometry, false),
        contentHeight: measuredContentHeight(geometry, false),
      };

      if (onDragFrame) {
        onDragFrame({ meta, metrics, geometry });
      } else {
        emitWarpMeta(meta);
        emitMeasure(geometry, false);
      }

      setRenderState((prev) => (prev ? { geometry, effects: EMPTY_EFFECTS } : null));
      return true;
    },
    [emitWarpMeta, emitMeasure, onDragFrame],
  );

  useLayoutEffect(() => {
    let isCancelled = false;

    const ctx: WarpStrategyContext = {
      layer,
      baseGeometryRef,
      baseLayoutCacheRef,
      baseLayoutSig: '',
      textShapeRef,
      runDragFastPath,
      lastDistortDragPaintRef,
      lastWaveDragPaintRef,
      lastWrapDragPaintRef,
    };

    const layoutSig = [
      layer.content.text,
      layer.font.family,
      layer.font.weight,
      layer.font.size,
      layer.layout.letterSpacing,
      layer.layout.lineHeight,
      layer.layout.mode,
      layer.layout.align,
      layer.layout.minSize,
      layer.layout.maxSize,
      layer.width,
      layer.layout.mode === 'scale-text' ? layer.height : '',
      layer.warp.type,
      layer.warp.type !== 'none' ? JSON.stringify(layer.warp.payload) : '',
      scaleTextSizingText ?? '',
      renderNonce,
      fontRevision,
    ].join('|');

    if (lastLayoutSigRef.current !== layoutSig) {
      lastLayoutSigRef.current = layoutSig;
      latestMeasureRef.current = '';
    }

    const widthFeedsLayout = layer.warp.type === 'none';
    const baseSig = [
      layer.content.text,
      layer.font.family,
      layer.font.weight,
      layer.font.size,
      layer.layout.letterSpacing,
      layer.layout.lineHeight,
      layer.layout.mode,
      layer.layout.align,
      layer.layout.minSize,
      layer.layout.maxSize,
      widthFeedsLayout ? layer.width : '',
      widthFeedsLayout && layer.layout.mode === 'scale-text' ? layer.height : '',
      scaleTextSizingText ?? '',
      fontRevision,
    ].join('|');
    ctx.baseLayoutSig = baseSig;

    async function ensureGeometry(): Promise<GeometryCacheEntry | null> {
      const cached = geometryCacheRef.current;
      if (cached && cached.sig === layoutSig) {
        return cached;
      }

      let baseGeometry: TextGeometry;
      const baseCached = baseLayoutCacheRef.current;
      if (baseCached && baseCached.sig === baseSig) {
        baseGeometry = baseCached.baseGeometry;
      } else {
        // A wave corner-resize just committed by SCALING the pre-drag base
        // (resizeMesh), not by re-laying out at the new font. Reuse that base
        // while it still tags the layer (same text keys + same font), so the
        // post-commit full render reproduces the drag preview exactly — frame
        // and glyphs don't snap on release. Any real edit (text, font, panel
        // input) changes a key and falls through to the true layout.
        const dragBase = layer.warp.type === 'wave' ? waveDragState.commitBase : null;
        const baseIsDragCommit =
          dragBase !== null &&
          dragBase.fontSize === layer.font.size &&
          dragBase.textKey === meshBaseTextKeyWithoutSize(layer);
        if (baseIsDragCommit) {
          baseGeometry = dragBase.geometry;
        } else {
          const layout = await FONT_ENGINE.layoutText({
            font: {
              family: layer.font.family,
              weight: layer.font.weight,
            },
            fontSize: layer.font.size,
            text: layer.content.text,
            letterSpacing: layer.layout.letterSpacing,
            lineHeight: layer.layout.lineHeight,
            boxWidth: hasUploadedShapeOutline(layer)
              ? layer.width
              : layer.warp.type !== 'none'
                ? undefined
                : layer.width,
            // Only scale-text constrains height (font scales to fill). fix-box/fit-height
            // leave height unconstrained so text flows naturally past the stored height.
            boxHeight: isScaleTextBox(layer) ? layer.height : undefined,
            mode: layer.layout.mode,
            align: layer.layout.align,
            minSize: layer.layout.minSize,
            maxSize: layer.layout.maxSize,
            minFontSize: textLayerMinFontSize(layer),
            scaleTextSizingText: isScaleTextBox(layer) ? scaleTextSizingText : undefined,
          });
          if (isCancelled) return null;
          baseGeometry = buildTextGeometry(layout);
        }
        baseLayoutCacheRef.current = { sig: baseSig, baseGeometry };
      }

      baseGeometryRef.current = baseGeometry;
      textBaseGeometryCache.set(layer.id, baseGeometry);
      // Tag the shared singleton with the owning layer id: resizeMesh reads this
      // base to precompute its preview and must never warp a sibling's text with
      // this layer's knots (the singleton is overwritten by the last layout run).
      distortDragState.baseGeometry = baseGeometry;
      distortDragState.baseGeometryLayerId = layer.id;
      waveDragState.baseGeometry = baseGeometry;
      waveDragState.baseGeometryLayerId = layer.id;
      wrapDragState.baseGeometry = baseGeometry;
      wrapDragState.baseGeometryLayerId = layer.id;

      const baseMeta: ArtworkTextWarpMeta = {
        textArcSpan: 0,
        naturalArcSpan: 0,
        arcMidOffset: 0,
        boundsX: baseGeometry.bounds.x,
        boundsY: baseGeometry.bounds.y,
      };

      if (MESH_WARP_TYPES.has(layer.warp.type) && !hasUploadedShapeOutline(layer)) {
        // What this full render will measure for the same text with another warp: a knot
        // drag's commit stores it with the warp (`meshWarpMeasure`). Only for the text this
        // base was laid out from (another view of the layer may show other text), and not
        // for an uploaded wrap shape, whose base layout follows the layer's width.
        const warpType = layer.warp.type;
        const base = baseGeometry;
        const baseText = meshBaseTextKey(layer);
        const measure = (next: ArtworkTextLayer) => {
          if (next.warp.type !== warpType || hasUploadedShapeOutline(next)) return null;
          if (meshBaseTextKey(withTextAffixes(next)) !== baseText) return null;
          const warped = warpStrategyFor(next.warp.type).applyWarp(base, next, baseMeta).geometry;
          return {
            width: measuredContentWidth(warped, false),
            height: measuredContentHeight(warped, false),
          };
        };
        meshWarpMeasureRef.current = measure;
        setMeshWarpMeasure(layer.id, measure);
      }

      // Area-Text path (US-07D v1.4): when a wrap layer carries an uploaded
      // custom shape with a dense outline, lay the text out directly inside
      // the silhouette (glyphs upright, per-line width via scanline). Skip
      // the 6-anchor envelope warp entirely — it cannot model the left/right
      // boundary of a complex shape. Preset built-ins keep the envelope path.
      let geometry: TextGeometry;
      let warpMeta: ArtworkTextWarpMeta;
      const wrapPayload =
        layer.warp.type === 'wrap' ? (layer.warp.payload as ArtworkTextWrapWarpPayload) : undefined;
      const uploadedOutline =
        layer.warp.type === 'wrap' ? wrapPayload?.uploadedShape?.outline : undefined;
      const hasUploadedOutline = uploadedOutline !== undefined;
      if (hasUploadedOutline && !wrapDragState.active) {
        wrapDragState.areaLayoutCache = {
          layerId: layer.id,
          align: layer.layout.align,
          baseGeometry,
        };
        geometry = warpTextIntoShape(artworkTextWarps, baseGeometry, layer, uploadedOutline);
        warpMeta = {
          ...baseMeta,
          boundsX: geometry.bounds.x,
          boundsY: geometry.bounds.y,
        };
      } else {
        const result = strategy.applyWarp(baseGeometry, layer, baseMeta);
        geometry = result.geometry;
        warpMeta = result.warpMeta;
      }

      // Same gesture gate as the warp-state hook (knot drags AND bounding-box
      // resizes) — both skip the mask so the sync fast path draws in one paint.
      const anyDragActive = isAnyDragActive();

      const entry: GeometryCacheEntry = {
        sig: layoutSig,
        geometry,
        mask: anyDragActive ? null : buildTextMask(geometry),
        warpMeta,
      };
      geometryCacheRef.current = entry;
      return entry;
    }

    function renderLayerFast(): boolean {
      const outcome = strategy.buildFastPath(ctx);
      if (!outcome) return false;

      if (outcome.mode === 'drag-emit') {
        return true;
      }

      // direct-emit: circle and mesh-resize branches emit + setState here. `prevGuard`
      // preserves the original behaviour — circle replaces the render state unconditionally
      // (it has no prior state on first drag), while mesh resize only updates an existing
      // state so the text doesn't pop in before the full render lands.
      emitWarpMeta(outcome.warpMeta);
      emitMeasure(outcome.geometry, false);
      if (outcome.prevGuard) {
        setRenderState((prev) =>
          prev ? { geometry: outcome.geometry, effects: EMPTY_EFFECTS } : null,
        );
      } else {
        setRenderState({
          geometry: outcome.geometry,
          effects: EMPTY_EFFECTS,
        });
      }
      return true;
    }

    async function renderLayerFull() {
      const shadowScale =
        textResizeDragState.active || getTextEffectPreview(layer.id)?.shadow !== undefined
          ? Math.min(effectScale, SHADOW_PREVIEW_EFFECT_SCALE)
          : effectScale;

      if (layer.warp.type === 'none' && textResizeDragState.active) {
        const now = performance.now();
        const sinceLastPaint = now - lastResizePaintRef.current;
        if (sinceLastPaint < RESIZE_REPAINT_INTERVAL_MS) {
          if (fullRenderTimerRef.current) clearTimeout(fullRenderTimerRef.current);
          fullRenderTimerRef.current = setTimeout(() => {
            void renderLayerFull();
          }, RESIZE_REPAINT_INTERVAL_MS - sinceLastPaint);
          return;
        }
        lastResizePaintRef.current = now;

        const entry = await ensureGeometry();
        if (isCancelled || !entry) return;
        const { geometry } = entry;
        emitMeasure(geometry, layer.warp.type === 'none');

        const previewState = renderStateRef.current;
        const hasBitmapEffects =
          layer.shadow.enabled || (layer.stroke.enabled && layer.stroke.weight > 0);
        const needsExactEffectRefresh = hasBitmapEffects && previewState?.geometry !== geometry;

        if (needsExactEffectRefresh) {
          const geometrySig = `${entry.sig}|${effectScale}`;
          const params = effectParamSigs(layer, shadowScale);
          const sig = `${geometrySig}|${params.all}`;
          const mask = entry.mask ?? buildTextMask(geometry);
          const effects = await renderEffectLayers(
            layer,
            mask,
            effectScale,
            {
              effects: previewState?.effects ?? EMPTY_EFFECTS,
              shadow: false,
              shadowForeground: false,
              stroke: false,
              // Normal text pattern is rendered directly from vector geometry. Reusing
              // its settled bitmap here avoids unrelated work on a resize frame.
              pattern: true,
            },
            shadowScale,
          );
          if (isCancelled) return;
          effectsCacheRef.current = { sig, geometrySig, params, effects };
          setRenderState({ geometry, effects });
          return;
        }

        // Pattern-only text stays on the vector fast path. Shadow/stroke always take the
        // exact path above whenever geometry changes because their offset/blur/weight are
        // fixed property values and must not be scaled with the glyph bitmap.
        setRenderState((prev) =>
          prev ? { ...prev, geometry } : { geometry, effects: EMPTY_EFFECTS },
        );
        return;
      }

      const entry = await ensureGeometry();
      if (isCancelled || !entry) return;
      const { geometry, warpMeta } = entry;

      emitWarpMeta(warpMeta);
      emitMeasure(geometry, layer.warp.type === 'none');

      const geometrySig = `${entry.sig}|${effectScale}`;
      const params = effectParamSigs(layer, shadowScale);
      const sig = `${geometrySig}|${params.all}`;

      const mask = entry.mask ?? buildTextMask(geometry);

      // During transforms that cannot reuse the plain-text resize preview (move,
      // rotate, warped resize/knot drag), hide the effect canvases and rebuild once
      // the gesture ends. This runs before the cache lookup so a move still hides them.
      if (isAnyTextDragActive()) {
        setRenderState({ geometry, effects: EMPTY_EFFECTS });

        if (effectsTimerRef.current) clearTimeout(effectsTimerRef.current);
        effectsTimerRef.current = setTimeout(() => {
          void (async () => {
            const built = await renderEffectLayers(layer, mask, effectScale);
            if (isCancelled) return;
            effectsCacheRef.current = { sig, geometrySig, params, effects: built };
            setRenderState({ geometry, effects: built });
          })();
        }, EFFECTS_SETTLE_MS);
        return;
      }

      // Not dragging: reuse the previously-built effect canvases when the
      // signature is unchanged (e.g. only position/fill changed) — no
      // re-rasterise, no GPU upload. Otherwise render the rAF-coalesced property preview.
      // The granular cache below preserves effect canvases whose params did not change.
      const cachedEffects = effectsCacheRef.current;
      if (cachedEffects && cachedEffects.sig === sig) {
        setRenderState({
          geometry,
          effects: cachedEffects.effects,
        });
        return;
      }

      void (async () => {
        const reusable =
          layer.warp.type === 'none' && cachedEffects?.geometrySig === geometrySig
            ? {
                effects: cachedEffects.effects,
                shadow: cachedEffects.params.shadow === params.shadow,
                shadowForeground: cachedEffects.params.shadowForeground === params.shadowForeground,
                stroke: cachedEffects.params.stroke === params.stroke,
                pattern:
                  cachedEffects.params.pattern === params.pattern ||
                  cachedEffects.params.patternSource === params.patternSource,
              }
            : undefined;
        if (reusable?.shadow && reusable.shadowForeground && reusable.stroke && reusable.pattern) {
          effectsCacheRef.current = {
            sig,
            geometrySig,
            params,
            effects: reusable.effects,
          };
          return;
        }
        const built = await renderEffectLayers(layer, mask, effectScale, reusable, shadowScale);
        if (isCancelled) return;
        effectsCacheRef.current = { sig, geometrySig, params, effects: built };
        setRenderState({ geometry, effects: built });
      })();
    }

    const tookFastPath = renderLayerFast();

    if (!tookFastPath) {
      if (fullRenderTimerRef.current) clearTimeout(fullRenderTimerRef.current);
      fullRenderTimerRef.current = setTimeout(() => {
        void renderLayerFull();
      }, 0);
    }

    return () => {
      isCancelled = true;
      if (effectsTimerRef.current) {
        clearTimeout(effectsTimerRef.current);
        effectsTimerRef.current = null;
      }
      if (fullRenderTimerRef.current) {
        clearTimeout(fullRenderTimerRef.current);
        fullRenderTimerRef.current = null;
      }
    };
  }, [
    layer,
    effectScale,
    renderNonce,
    fontRevision,
    scaleTextSizingText,
    emitWarpMeta,
    emitMeasure,
    runDragFastPath,
    strategy,
  ]);

  useEffect(() => {
    const ctx: WarpStrategyContext = {
      layer,
      baseGeometryRef,
      baseLayoutCacheRef,
      baseLayoutSig: '',
      textShapeRef,
      runDragFastPath,
      lastDistortDragPaintRef,
      lastWaveDragPaintRef,
      lastWrapDragPaintRef,
    };
    return strategy.registerFastPath(ctx);
  }, [layer, runDragFastPath, strategy]);

  if (!renderState) {
    return {
      renderState: null,
      effectiveGeo: {} as TextGeometry,
      effectiveBounds: { x: 0, y: 0 },
      textShapeRef,
      effectScale,
      isPlainText: layer.warp.type === 'none',
    };
  }

  const isDistortResize =
    layer.warp.type === 'distort' &&
    distortDragState.resizeActive &&
    distortDragState.resizeLayerId === layer.id;
  const isWaveResize =
    layer.warp.type === 'wave' &&
    waveDragState.resizeFontSize > 0 &&
    waveDragState.resizeLayerId === layer.id;
  const isWrapResize =
    layer.warp.type === 'wrap' &&
    wrapDragState.resizeActive &&
    wrapDragState.resizeLayerId === layer.id;
  const isAnyResize = isDistortResize || isWaveResize || isWrapResize;
  const resizeGeo = strategy.isResizing(layer) ? strategy.resizeGeometry(layer) : null;
  const liveDragGeo = isAnyResize ? null : getDragLiveGeo(layer.warp.type, layer.id);
  const effectiveGeo = liveDragGeo ?? resizeGeo ?? renderState.geometry;
  const effectiveBounds = getEffectiveBounds(
    isDistortResize,
    isWaveResize,
    isWrapResize,
    distortDragState,
    waveDragState,
    wrapDragState,
    boundsOverride,
    effectiveGeo.bounds,
  );

  const isPlainText = layer.warp.type === 'none';

  return {
    renderState,
    effectiveGeo,
    effectiveBounds,
    textShapeRef,
    effectScale,
    isPlainText,
  };
}
