import type { ArtworkLayoutBackgroundConfig } from '@makeit-pod/core/artwork/model/layout';
import { DEFAULT_LAYOUT_BACKGROUND } from '@makeit-pod/core/artwork/model/layoutDefaults';
import {
  resolveLayoutBackgroundKonva,
  type KonvaBackgroundProps,
} from '@/lib/artwork/resolveLayoutBackgroundKonva';

export type BoardBackgroundFillProps = KonvaBackgroundProps & {
  // Konva types fillPatternImage as HTMLImageElement but accepts any
  // CanvasImageSource at runtime — the pattern canvas is cast at creation.
  fillPatternImage?: HTMLImageElement;
  fillPatternScaleX?: number;
  fillPatternScaleY?: number;
  fillPatternRepeat?: string;
};

/** Cell size in on-screen px — kept constant across zoom via fillPatternScale. */
const PATTERN_CELL_PX = 10;
/**
 * Author the pattern canvas at 2x resolution so cells stay crisp on
 * devicePixelRatio-2 displays; fillPatternScale divides it back to world units.
 */
const PATTERN_RESOLUTION = 2;
const PATTERN_LIGHT = '#FFFFFF';
const PATTERN_DARK = '#EFEFEF';

/**
 * undefined = not created yet; null = creation failed (cached, no retry —
 * mirroring the domTextMeasure.ts lazy-singleton convention).
 */
let cachedPattern: HTMLCanvasElement | null | undefined;

/**
 * Shared checkerboard canvas used as the transparency indicator fill for
 * `transparent` layout backgrounds. One instance for the whole app; never
 * mutated after creation (Konva's per-shape pattern cache holds a live
 * reference to this canvas).
 *
 * Capture-safety note: the board background Rect carries no `id`, and
 * `captureLayersThumbnail` (objectThumbnail.ts) hides id-less group children
 * before `stage.toDataURL` — so this pattern is excluded from current
 * thumbnails. Any future full-stage export must hide this node explicitly.
 */
export function getTransparencyPattern(): HTMLCanvasElement | null {
  if (cachedPattern !== undefined) return cachedPattern;
  const canvas = createPattern();
  cachedPattern = canvas;
  return canvas;
}

/** Build the checkerboard canvas. The caller caches the null (no retry). */
function createPattern(): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    // eslint-disable-next-line no-console
    console.error('[transparencyPattern] 2d context unavailable — checkerboard disabled');
    return null;
  }
  const cell = PATTERN_CELL_PX * PATTERN_RESOLUTION;
  canvas.width = cell * 2;
  canvas.height = cell * 2;
  ctx.fillStyle = PATTERN_LIGHT;
  ctx.fillRect(0, 0, cell, cell);
  ctx.fillRect(cell, cell, cell, cell);
  ctx.fillStyle = PATTERN_DARK;
  ctx.fillRect(cell, 0, cell, cell);
  ctx.fillRect(0, cell, cell, cell);
  return canvas;
}

/**
 * Resolve a layout background into Konva `Rect` fill props.
 *
 * Non-transparent modes pass `resolveLayoutBackgroundKonva` output through
 * untouched. Transparent mode adds the checkerboard pattern scaled so cells
 * stay ~10 screen px at any zoom (like the stroke zoom-compensation in
 * `ArtworkBoardBackground`). When the pattern is unavailable (SSR or a failed
 * 2d context), falls back to the current hit-only transparent behavior — the
 * rect stays fully interactive.
 */
export function resolveBoardBackgroundFillProps(
  background: ArtworkLayoutBackgroundConfig | undefined,
  width: number,
  height: number,
  zoom: number,
  getPattern: () => HTMLCanvasElement | null = getTransparencyPattern,
): BoardBackgroundFillProps {
  const resolved = resolveLayoutBackgroundKonva(background, width, height);
  const isTransparent = (background ?? DEFAULT_LAYOUT_BACKGROUND).mode === 'transparent';
  if (!isTransparent) return resolved;
  const pattern = getPattern();
  if (!pattern) return resolved;
  const scale = 1 / (PATTERN_RESOLUTION * Math.max(zoom, 0.001));
  return {
    ...resolved,
    fillPatternImage: pattern as unknown as HTMLImageElement,
    fillPatternScaleX: scale,
    fillPatternScaleY: scale,
    fillPatternRepeat: 'repeat',
  };
}
