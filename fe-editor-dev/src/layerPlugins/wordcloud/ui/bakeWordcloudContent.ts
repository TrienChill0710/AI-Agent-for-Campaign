import type { BakeServices } from '@makeit-pod/core/artwork/bake/types';
import { type BakedContentResult, createBakedContentCache } from '@/lib/artwork/bakedContentCache';
import { type BakedLayerContent, bakeLayerContent } from '@/lib/artwork/bakedLayerSpec';
import { fontEngine } from '@/lib/artwork/textEngine/fonts/fontEngine';
import { bakeWordcloudLayer } from '@makeit-pod/core/artwork/layers/wordcloud/bake';
import { isLayoutCurrent } from '@makeit-pod/core/artwork/layers/wordcloud/engine/resolve-layout';
import { REF_BOARD } from '@makeit-pod/core/artwork/layers/wordcloud/engine/limits';
import type {
  WcLayout,
  WordcloudConfig,
} from '@makeit-pod/core/artwork/layers/wordcloud/engine/types';
import { resolveWordcloudPaint } from '@makeit-pod/core/artwork/layers/wordcloud/paint/wordcloud-paint';
import {
  type LoadedOutlines,
  loadWordOutlines,
} from '@makeit-pod/core/artwork/layers/wordcloud/engine/word-outlines';
import { wordcloudTexts } from '@makeit-pod/core/artwork/layers/wordcloud/engine/wordcloud-texts';
import type { ArtworkWordcloudLayer } from '@makeit-pod/core/artwork/layers/wordcloud/schema';
import { computeWordcloudLayout } from './layout/wordcloud-layout-client';

const wordcloudEditorServices: BakeServices = { fontEngine, imageSize: () => null };

/** Outlines of every word of `config` in its font and warp (cached per font, warp and text). */
export function loadLayerOutlines(config: WordcloudConfig): Promise<LoadedOutlines> {
  return loadWordOutlines(wordcloudEditorServices, config, wordcloudTexts(config));
}

/** Baked box: the reference board, so resizing the layer never re-bakes. */
const CONTENT_BOX = { width: REF_BOARD, height: REF_BOARD };

/**
 * The layer with a layout matching its inputs. A layer never generated (or whose snapshot
 * went stale) gets one from the layout worker, so the bake below does not lay out on the
 * main thread. Only the drawing uses it: the document is not changed.
 */
async function withCurrentLayout(
  layer: ArtworkWordcloudLayer,
  outlines: LoadedOutlines,
): Promise<ArtworkWordcloudLayer> {
  const config = layer.wordcloud;
  if (isLayoutCurrent(config)) return layer;
  const { layout } = await computeWordcloudLayout(config, outlines);
  return { ...layer, wordcloud: { ...config, layout } };
}

/**
 * The Word Cloud as the render server draws it; the canvas draws this contain-fit.
 * `degraded` = a word had no outline (font not ready): the caller must not cache it.
 */
export async function bakeWordcloudContent(
  layer: ArtworkWordcloudLayer,
): Promise<{ content: BakedLayerContent | null; degraded: boolean }> {
  const outlines = await loadLayerOutlines(layer.wordcloud);
  const resolved = await withCurrentLayout(layer, outlines);
  const content = await bakeLayerContent(
    resolved,
    bakeWordcloudLayer,
    wordcloudEditorServices,
    CONTENT_BOX,
  );
  return { content, degraded: outlines.degraded };
}

/**
 * The snapshot the bake draws for `config`: its current layout (else one from the layout
 * worker) with the paint frozen in. Null when a word has no outline yet (never freeze that).
 */
export async function computeWordcloudSnapshot(config: WordcloudConfig): Promise<WcLayout | null> {
  let layout = isLayoutCurrent(config) ? config.layout : null;
  if (!layout) {
    const outlines = await loadLayerOutlines(config);
    if (outlines.degraded) return null;
    layout = (await computeWordcloudLayout(config, outlines)).layout;
  }
  return { ...layout, paint: resolveWordcloudPaint(config, layout) };
}

export const wordcloudContentCache = createBakedContentCache();

/** Only what is drawn keys the bake (personalize does not change the drawing). */
export function wordcloudContentKey(wordcloud: ArtworkWordcloudLayer['wordcloud']): string {
  return JSON.stringify({ ...wordcloud, personalize: undefined });
}

export function loadWordcloudContent(layer: ArtworkWordcloudLayer): Promise<BakedContentResult> {
  return wordcloudContentCache.load(wordcloudContentKey(layer.wordcloud), () =>
    bakeWordcloudContent(layer),
  );
}
