import { bakeCrosswordLayer } from '@makeit-pod/core/artwork/layers/crossword/bake';
import {
  CROSSWORD_BOARD_PADDING,
  crosswordBoardSize,
} from '@makeit-pod/core/artwork/layers/crossword/board';
import type { ArtworkCrosswordLayer } from '@makeit-pod/core/artwork/layers/crossword/schema';
import { type BakedContentResult, createBakedContentCache } from '@/lib/artwork/bakedContentCache';
import { type BakedLayerContent, bakeLayerContent } from '@/lib/artwork/bakedLayerSpec';
import { fontEngine } from '@/lib/artwork/textEngine/fonts/fontEngine';
import { loadImageElement } from '@/lib/artwork/textEngine/utils/canvas';

/** The uploaded pattern image, whose natural size baking needs to cover a tile with it. */
export function crosswordCustomPatternUrl(layer: ArtworkCrosswordLayer): string | null {
  const { background } = layer.crossword;
  return background.mode === 'pattern' && background.pattern === 'custom'
    ? (background.patternImageDataUrl ?? null)
    : null;
}

async function patternImageSize(layer: ArtworkCrosswordLayer) {
  const src = crosswordCustomPatternUrl(layer);
  if (!src) return null;
  try {
    const image = await loadImageElement(src);
    return { src, size: { width: image.naturalWidth, height: image.naturalHeight } };
  } catch {
    return null;
  }
}

/**
 * The crossword board as the render server draws it (tiles, strokes, letters laid out
 * by the font engine, patterns), baked in the box that fits it at scale 1: the board
 * (`crosswordBoardSize`) with `CROSSWORD_BOARD_PADDING` on every side. The canvas item
 * scales and centres it where `fitCrosswordBoard` puts the board in the layer box, which
 * is where baking puts it, so a resize only moves it. A pattern image that the layer saved without its asset id takes
 * `patternAssetId`, the id the artwork's pattern list has for that URL (the render server
 * looks it up the same way); without either it is left out and the tile keeps its colour.
 */
export async function bakeCrosswordContent(
  layer: ArtworkCrosswordLayer,
  patternAssetId: number | null = null,
): Promise<BakedLayerContent | null> {
  const board = crosswordBoardSize(layer.crossword.layout, layer.crossword.tileGap);
  if (board.width <= 0 || board.height <= 0) return null;
  const pattern = await patternImageSize(layer);
  return bakeLayerContent(
    layer,
    bakeCrosswordLayer,
    {
      fontEngine,
      imageSize: (src) => (pattern && src === pattern.src ? pattern.size : null),
      patternAssetId: (url) => (pattern && url === pattern.src ? patternAssetId : null),
    },
    {
      width: board.width + CROSSWORD_BOARD_PADDING * 2,
      height: board.height + CROSSWORD_BOARD_PADDING * 2,
    },
  );
}

export const crosswordContentCache = createBakedContentCache();

const patternAssetIdByUrl = new Map<string, number>();

export function knownCrosswordPatternAssetId(layer: ArtworkCrosswordLayer): number | null {
  const url = crosswordCustomPatternUrl(layer);
  return url ? (patternAssetIdByUrl.get(url) ?? null) : null;
}

export function crosswordContentKey(
  crossword: ArtworkCrosswordLayer['crossword'],
  patternAssetId: number | null,
): string {
  return JSON.stringify([crossword, patternAssetId]);
}

export function loadCrosswordContent(
  layer: ArtworkCrosswordLayer,
  patternAssetId: number | null = knownCrosswordPatternAssetId(layer),
): Promise<BakedContentResult> {
  const url = crosswordCustomPatternUrl(layer);
  if (url && patternAssetId !== null) patternAssetIdByUrl.set(url, patternAssetId);
  return crosswordContentCache.load(
    crosswordContentKey(layer.crossword, patternAssetId),
    async () => ({
      content: await bakeCrosswordContent(layer, patternAssetId),
    }),
  );
}
