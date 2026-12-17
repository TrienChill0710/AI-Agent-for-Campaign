import type { BakeServices } from '@makeit-pod/core/artwork/bake/types';
import { type BakedContentResult, createBakedContentCache } from '@/lib/artwork/bakedContentCache';
import { type BakedLayerContent, bakeLayerContent } from '@/lib/artwork/bakedLayerSpec';
import { fontEngine } from '@/lib/artwork/textEngine/fonts/fontEngine';
import { bakeWordsearchLayer } from '@makeit-pod/core/artwork/layers/wordsearch/bake';
import { brushLoadFailed } from '@makeit-pod/core/artwork/layers/wordsearch/paint/wordsearch-brush-loader';
import { WS_REF_CELL } from '@makeit-pod/core/artwork/layers/wordsearch/paint/wordsearch-cell-layout';
import type { ArtworkWordsearchLayer } from '@makeit-pod/core/artwork/layers/wordsearch/schema';

const editorServices: BakeServices = { fontEngine, imageSize: () => null };

/** Baked box: the grid at the reference cell size, so resizing the layer never re-bakes. */
function wordsearchContentBox(layer: ArtworkWordsearchLayer) {
  const { grid, columns, rows } = layer.wordsearch;
  return {
    width: (grid?.columns ?? columns) * WS_REF_CELL,
    height: (grid?.rows ?? rows) * WS_REF_CELL,
  };
}

/**
 * The Word Search as the render server draws it; the canvas draws this contain-fit. The font is
 * awaited by the bake. `degraded` = a glyph or brush failed to load and a fallback was drawn, so
 * the caller must not cache this result.
 */
export async function bakeWordsearchContent(
  layer: ArtworkWordsearchLayer,
): Promise<{ content: BakedLayerContent | null; degraded: boolean }> {
  let glyphFailed = false;
  const services: BakeServices = {
    ...editorServices,
    fontEngine: {
      ...fontEngine,
      layoutText: (input) =>
        fontEngine.layoutText(input).catch((error: unknown) => {
          glyphFailed = true;
          throw error;
        }),
    },
  };
  const content = await bakeLayerContent(
    layer,
    bakeWordsearchLayer,
    services,
    wordsearchContentBox(layer),
  );
  const degraded = glyphFailed || brushLoadFailed(layer.wordsearch.highlight.style);
  return { content, degraded };
}

export const wordsearchContentCache = createBakedContentCache();

export function wordsearchContentKey(wordsearch: ArtworkWordsearchLayer['wordsearch']): string {
  return JSON.stringify({ ...wordsearch, personalize: undefined });
}

export function loadWordsearchContent(layer: ArtworkWordsearchLayer): Promise<BakedContentResult> {
  return wordsearchContentCache.load(wordsearchContentKey(layer.wordsearch), () =>
    bakeWordsearchContent(layer),
  );
}
