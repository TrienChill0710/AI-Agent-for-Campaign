import type { TextMask } from '@makeit-pod/core/artwork/engines/text/types';
import type { ArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/schema';
import {
  clampEffectScale,
  createCanvas,
  getCanvasContext,
  loadImageElement,
} from '@/lib/artwork/textEngine/utils/canvas';
import { drawPathCommands } from '@/lib/artwork/textEngine/render/pathCanvasRenderer';
import type { TextEffectCanvasLayer } from './renderTextStroke';
import {
  textPatternAlpha,
  textPatternScale,
} from '@makeit-pod/core/artwork/layers/text/textPattern';
import {
  type PatternTileStyle,
  TEXT_PATTERN_INK,
} from '@makeit-pod/core/artwork/engines/pattern/tiles';
import { paintPatternTile } from '@/lib/artwork/patternTile';

const textureTileCache = new Map<PatternTileStyle, HTMLCanvasElement>();
const customImageCache = new Map<string, HTMLImageElement>();

/** The texture tile baking draws (`engines/pattern/tiles`), painted once per style. */
function getTextureTile(style: PatternTileStyle): HTMLCanvasElement {
  const cached = textureTileCache.get(style);
  if (cached) return cached;
  const tile = paintPatternTile(style, TEXT_PATTERN_INK);
  textureTileCache.set(style, tile);
  return tile;
}

async function getCustomImage(src: string): Promise<HTMLImageElement> {
  const cached = customImageCache.get(src);
  if (cached) return cached;
  const image = await loadImageElement(src);
  customImageCache.set(src, image);
  return image;
}

export function renderVectorTextPattern(
  ctx: CanvasRenderingContext2D,
  layer: ArtworkTextLayer,
  mask: Pick<TextMask, 'paths' | 'bounds'>,
): boolean {
  if (!layer.pattern.enabled || layer.pattern.style === 'none') return false;

  const style = layer.pattern.style;
  const patternSource =
    style === 'custom'
      ? layer.pattern.imageSrc
        ? (customImageCache.get(layer.pattern.imageSrc) ?? null)
        : null
      : getTextureTile(style);
  if (!patternSource) return false;

  const pattern = ctx.createPattern(patternSource, 'repeat');
  if (!pattern) return false;
  if ('setTransform' in pattern) {
    pattern.setTransform(
      new DOMMatrix().translate(8, 8).scale(textPatternScale(style, layer.pattern.scale)),
    );
  }

  ctx.save();
  drawPathCommands(ctx, mask.paths);
  ctx.clip('nonzero');
  ctx.globalAlpha *= textPatternAlpha(style);
  ctx.fillStyle = pattern;
  ctx.fillRect(
    mask.bounds.x - 8,
    mask.bounds.y - 8,
    mask.bounds.width + 16,
    mask.bounds.height + 16,
  );
  ctx.restore();
  return true;
}

export async function renderTextPattern(
  layer: ArtworkTextLayer,
  mask: TextMask,
  desiredScale: number,
): Promise<TextEffectCanvasLayer | null> {
  if (!layer.pattern.enabled || layer.pattern.style === 'none') return null;

  const style = layer.pattern.style;
  const padding = 8;
  const width = mask.bounds.width + padding * 2;
  const height = mask.bounds.height + padding * 2;
  const scale = clampEffectScale(desiredScale, width, height);
  const canvas = createCanvas(width * scale, height * scale);
  const ctx = getCanvasContext(canvas);
  const offsetX = padding - mask.bounds.x;
  const offsetY = padding - mask.bounds.y;

  let patternSource: CanvasImageSource | null = null;
  if (style === 'custom') {
    patternSource = layer.pattern.imageSrc ? await getCustomImage(layer.pattern.imageSrc) : null;
  } else {
    patternSource = getTextureTile(style);
  }

  if (!patternSource) return null;

  const pattern = ctx.createPattern(patternSource, 'repeat');
  if (!pattern) return null;

  const safeScale = textPatternScale(style, layer.pattern.scale);
  if ('setTransform' in pattern) {
    pattern.setTransform(new DOMMatrix().translate(padding, padding).scale(safeScale));
  }

  ctx.save();
  ctx.scale(scale, scale);
  drawPathCommands(ctx, mask.paths, offsetX, offsetY);
  ctx.clip('nonzero');
  ctx.globalAlpha = textPatternAlpha(style);
  ctx.fillStyle = pattern;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();

  return {
    canvas,
    x: mask.bounds.x - padding,
    y: mask.bounds.y - padding,
    // The canvas is a whole number of pixels; draw it at that size so its content is
    // not squeezed by the rounding.
    width: canvas.width / scale,
    height: canvas.height / scale,
  };
}
