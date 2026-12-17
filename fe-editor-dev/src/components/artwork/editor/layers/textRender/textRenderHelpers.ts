import type { ArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/schema';
import type { ArtworkTextWrapWarpPayload } from '@makeit-pod/core/artwork/layers/text/warp/engine/types';
import type { TextGeometry } from '@makeit-pod/core/artwork/engines/text/types';
import type { TextEffectLayers } from '@/lib/artwork/textEngine/render/renderEffectLayers';
import { distortDragState } from '@/lib/artwork/warpText/distort/distortDragState';
import { waveDragState } from '@/lib/artwork/warpText/wave/waveDragState';
import { wrapDragState } from '@/lib/artwork/warpText/wrap/wrapDragState';
import { canvasGestureState } from '@/lib/artwork/canvasGestureState';
import { layerGroupDragState } from '@/components/artwork/editor/layers/text/artworkTextWarpHelpers';

export type ArtworkTextRenderMetrics = {
  contentWidth: number;
  contentHeight: number;
};

export type ArtworkTextWarpMeta = {
  textArcSpan: number;
  naturalArcSpan: number;
  arcMidOffset: number;
  boundsX?: number;
  boundsY?: number;
};

export type RenderState = {
  geometry: TextGeometry;
  effects: TextEffectLayers;
};

export type GeometryCacheEntry = {
  sig: string;
  geometry: TextGeometry;
  mask: import('@makeit-pod/core/artwork/engines/text/types').TextMask | null;
  warpMeta: ArtworkTextWarpMeta;
};

export const renderStateCache = new Map<string, RenderState>();

// Resize preview writes are already coalesced to one requestAnimationFrame in
// useArtworkTextResize. Keep the geometry guard at roughly one browser frame so
// high-frequency pointer events cannot queue duplicate font layouts.
export const RESIZE_REPAINT_INTERVAL_MS = 16;

// Transform gestures that cannot safely reuse the old effect bitmap hide it temporarily,
// then rebuild once this long after the gesture settles. Plain-text resize uses its own
// exact per-frame effect path.
export const EFFECTS_SETTLE_MS = 140;

// Shadow bitmaps rebuilt on every slider/resize frame render at this scale at
// most; the full-resolution pass runs once the gesture settles.
export const SHADOW_PREVIEW_EFFECT_SCALE = 2;

export function effectParamSigs(
  layer: ArtworkTextLayer,
  shadowScale: number,
): {
  all: string;
  shadow: string;
  shadowForeground: string;
  stroke: string;
  pattern: string;
  patternSource: string;
} {
  const shadow = `${JSON.stringify(layer.shadow)}|${shadowScale}`;
  const shadowForeground =
    layer.shadow.enabled && layer.shadow.style === 'outline'
      ? `${shadow}|${JSON.stringify(layer.fill)}`
      : shadow;
  const stroke = JSON.stringify(layer.stroke);
  const pattern = JSON.stringify(layer.pattern);
  return {
    all: [shadowForeground, stroke, pattern].join('\u001f'),
    shadow,
    shadowForeground,
    stroke,
    pattern,
    patternSource: JSON.stringify([
      layer.pattern.enabled,
      layer.pattern.style,
      layer.pattern.imageSrc,
    ]),
  };
}

/** True while any transform gesture is in flight — dragging a layer (translate),
 *  dragging a selection-chrome handle (resize/rotate), or dragging a warp knot.
 *  The pipeline handles plain-text resize first; other gestures hide effects until end. */
export function isAnyTextDragActive(): boolean {
  return (
    distortDragState.active ||
    distortDragState.resizeActive ||
    waveDragState.active ||
    waveDragState.resizeFontSize > 0 ||
    wrapDragState.active ||
    wrapDragState.resizeActive ||
    layerGroupDragState.active ||
    canvasGestureState.active
  );
}

/** Mesh-base layout identity WITHOUT the font size. A corner resize scales the
 *  pre-drag base by the font ratio instead of re-laying out, so a font-only
 *  change must not invalidate the base the drag left behind (the drag's scaled
 *  base is reused for the commit to avoid a release snap). */
export function meshBaseTextKeyWithoutSize(layer: ArtworkTextLayer): string {
  return [
    layer.content.text,
    layer.font.family,
    layer.font.weight,
    layer.layout.letterSpacing,
    layer.layout.lineHeight,
    layer.layout.mode,
    layer.layout.align,
    layer.layout.minSize,
    layer.layout.maxSize,
  ].join('|');
}

/** True when a wrap layer carries an uploaded custom shape outline. */
export function hasUploadedShapeOutline(layer: ArtworkTextLayer): boolean {
  if (layer.warp.type !== 'wrap') return false;
  const payload = layer.warp.payload as ArtworkTextWrapWarpPayload | null;
  return !!payload?.uploadedShape?.outline;
}

/** Resolves the live drag geometry (preview) for distort/wave/wrap by warp type.
 *  Returns null during corner-resize (handled separately via resizeGeo). */
export function getDragLiveGeo(
  warpType: ArtworkTextLayer['warp']['type'],
  layerId?: string,
): TextGeometry | null {
  if (warpType === 'distort') {
    if (layerId !== undefined && distortDragState.activeLayerId !== layerId) return null;
    return distortDragState.liveGeometry;
  }
  if (warpType === 'wave') {
    if (layerId !== undefined && waveDragState.activeLayerId !== layerId) return null;
    return waveDragState.liveGeometry;
  }
  if (warpType === 'wrap') {
    if (!wrapDragState.active) return null;
    if (layerId !== undefined && wrapDragState.activeLayerId !== layerId) return null;
    return wrapDragState.liveGeometry;
  }
  return null;
}

/** Picks the bounds used for contentOffset during corner-resize, falling back to
 *  boundsOverride or the effective geometry bounds when no resize is active. */
export function getEffectiveBounds(
  isDistortResize: boolean,
  isWaveResize: boolean,
  isWrapResize: boolean,
  distort: typeof distortDragState,
  wave: typeof waveDragState,
  wrap: typeof wrapDragState,
  boundsOverride: { x: number; y: number } | undefined,
  fallbackBounds: TextGeometry['bounds'],
): { x: number; y: number } {
  if (isDistortResize && distort.resizeGeometry) return distort.resizeBounds;
  if (isWaveResize && wave.resizeGeometry) return wave.resizeBounds;
  if (isWrapResize && wrap.resizeGeometry) return wrap.resizeBounds;
  return boundsOverride ?? fallbackBounds;
}
