/**
 * Display-resolution cache policy for canvas layer content.
 *
 * POD canvases store data at print resolution (e.g. 4500×4500) while the
 * screen only ever needs a much smaller raster. Baking each layer's content
 * into a bitmap at the current display resolution turns per-frame redraws
 * (pan/zoom) into cheap drawImage calls, while the source data stays
 * untouched at print resolution.
 *
 * Quality rules:
 * - The bake resolution follows the effective on-screen scale (zoom × stage
 *   pixelRatio) so a cached layer looks identical to a live-rendered one.
 * - Re-bakes are bucketed (0.25 steps) so small zoom jitter does not churn
 *   caches; a boundary crossing re-bakes at the new resolution.
 * - Text above `TEXT_LIVE_CACHE_PIXEL_RATIO` renders live instead of from
 *   cache so glyphs stay perfectly crisp when reading at high zoom.
 */

/** Floor for the bake ratio — prevents unbounded canvas memory at extreme zoom-out. */
export const DISPLAY_CACHE_MIN_PIXEL_RATIO = 0.25;
/** Ceiling for the bake ratio — bounds memory; re-bake-on-settle keeps rest-quality crisp. */
export const DISPLAY_CACHE_MAX_PIXEL_RATIO = 2;
/** Stage-level pixelRatio cap, mirrored from ArtworkCanvasStage (L2: 2 → 1.5). */
export const STAGE_PIXEL_RATIO_CAP = 1.5;
/** Above this bake ratio, text layers render live instead of from cache. */
export const TEXT_LIVE_CACHE_PIXEL_RATIO = 1.5;
/** Quantization step (0.25 in device px per world px) for re-bake buckets. */
export const DISPLAY_CACHE_BUCKET_STEP = 0.25;
/**
 * Master switch for the display cache — set `false` to render every layer live
 * (no Konva `cache()`). Used to bisect rendering regressions: with this off and
 * layers still hidden, the fault is outside the cache path.
 */
export const DISPLAY_CACHE_ENABLED = true;

/**
 * Bake ratio in device pixels per layer-local unit, tracking the effective
 * on-screen scale (zoom × stage pixelRatio) within [min, max]. A ratio of 1
 * means the cached bitmap carries the same detail the screen can show at that
 * zoom — baking higher would only waste memory, lower would look soft.
 */
export function computeDisplayCachePixelRatio(
  zoom: number | undefined,
  devicePixelRatio: number,
): number {
  const stagePixelRatio = Math.min(devicePixelRatio || 1, STAGE_PIXEL_RATIO_CAP);
  const ratio = (zoom ?? 1) * stagePixelRatio;
  return Math.min(Math.max(ratio, DISPLAY_CACHE_MIN_PIXEL_RATIO), DISPLAY_CACHE_MAX_PIXEL_RATIO);
}

const DISPLAY_CACHE_MAX_BITMAP_SIDE = 1024;

export function computeLayerCachePixelRatio(
  zoom: number | undefined,
  devicePixelRatio: number,
  rectWidth: number,
  rectHeight: number,
): number {
  const base = computeDisplayCachePixelRatio(zoom, devicePixelRatio);
  const onScreen = (zoom ?? 1) * (devicePixelRatio || 1);
  const longestSide = Math.max(rectWidth, rectHeight);
  if (onScreen <= base || !(longestSide > 0)) return base;
  return Math.max(base, Math.min(onScreen, DISPLAY_CACHE_MAX_BITMAP_SIDE / longestSide));
}

/** Quantized bucket so small zoom jitter does not re-bake every step. */
export function displayCacheBucket(zoom: number | undefined, devicePixelRatio: number): number {
  return Math.round(
    computeDisplayCachePixelRatio(zoom, devicePixelRatio) / DISPLAY_CACHE_BUCKET_STEP,
  );
}

/**
 * Whether a bake rect produces a usable bitmap at the given pixel ratio.
 *
 * Konva's own `cache()` only rejects world-space zero rects (`!width`), not the
 * device-pixel size of the offscreen canvas: `SceneCanvas.setWidth` assigns
 * `_canvas.width = width * pixelRatio` WITHOUT rounding, so a rect whose scaled
 * size is < 1 device px rounds down to a 0-sized canvas element. The cache then
 * "succeeds" with a blank bitmap and the node draws nothing — the layer is
 * silently hidden. Require at least 1 device px (raw product, no ceil) so the
 * element can never round to 0.
 */
export function canBakeCacheRect(
  rectWidth: number,
  rectHeight: number,
  pixelRatio: number,
): boolean {
  return (
    rectWidth > 0 && rectHeight > 0 && rectWidth * pixelRatio >= 1 && rectHeight * pixelRatio >= 1
  );
}

export type DisplayCachePolicyInput = {
  layerType?: string;
  /** Mesh-warp type on text layers ('none' | 'distort' | 'wave' | 'wrap' | 'circle'). */
  warpType?: string;
  isSelected: boolean;
  isMultiSelected?: boolean;
  cachePixelRatio: number;
  /**
   * The content is already a display-resolution bitmap (`useBakedContentBitmap`: Word Cloud,
   * QR code, Word Search, runtime plugins). A cache would resample it a second time, off by a
   * sub-pixel, so the layer looked soft whenever it was not selected (user 2026-12-07).
   */
  rasterContent?: boolean;
};

/**
 * Whether a layer's content may be replaced by a display-resolution bitmap.
 *
 * Caching flattens the subtree into a single draw — acceptable only for
 * passive content. Interactive layers must render live:
 * - selected / multi-selected layers (dragging, resizing, text editing, chrome);
 * - IMAGE and raster content (already a display bitmap — a cache would only resample it);
 * - OBJECT (nested interactive children, mask groups, drill-down hit-testing);
 * - mesh-warp text (its fast path mutates Konva nodes imperatively, which would
 *   leave a cached bitmap stale);
 * - TEXT beyond the live threshold (keep glyphs crisp while reading at high zoom).
 */
export function shouldCacheLayerContent({
  layerType,
  warpType,
  isSelected,
  isMultiSelected = false,
  cachePixelRatio,
  rasterContent = false,
}: DisplayCachePolicyInput): boolean {
  if (!DISPLAY_CACHE_ENABLED) return false;
  if (isSelected || isMultiSelected) return false;
  if (rasterContent || layerType === 'IMAGE' || layerType === 'OBJECT') return false;
  if (warpType && warpType !== 'none') return false;
  if (layerType === 'TEXT' && cachePixelRatio > TEXT_LIVE_CACHE_PIXEL_RATIO) return false;
  return true;
}
