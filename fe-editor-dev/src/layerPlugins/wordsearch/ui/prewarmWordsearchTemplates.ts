import { ensureCssFontFace } from '@/lib/artwork/textEngine/fonts/fontLoader';
import { fontEngine } from '@/lib/artwork/textEngine/fonts/fontEngine';
import { loadHarfBuzzShaper } from '@/lib/artwork/textEngine/shaping/loadHarfBuzzShaper';
import { createWordsearchLayerFromTemplate } from '@makeit-pod/core/artwork/layers/wordsearch/create-wordsearch-layer-from-template';
import { loadBrush } from '@makeit-pod/core/artwork/layers/wordsearch/paint/wordsearch-brush-loader';
import { WORDSEARCH_TEMPLATES } from '@makeit-pod/core/artwork/layers/wordsearch/templates';
import { loadWordsearchContent } from './bakeWordsearchContent';

/** Any box: the baked content (and its cache key) does not depend on where the layer sits. */
const PREBAKE_BOX = { x: 0, y: 0, width: 400, height: 400 };

const ignore = () => {};

let assetsWarmed = false;

/**
 * Starts the one-off downloads a template's first bake waits on: the HarfBuzz wasm, the template
 * fonts (engine + CSS face) and their brush chunks. Each loader caches and dedupes, and a failed
 * load is retried by the real bake, so this is fire-and-forget. Runs once per session.
 */
export function warmWordsearchTemplateAssets(): void {
  if (assetsWarmed) return;
  assetsWarmed = true;
  loadHarfBuzzShaper().catch(ignore);
  const fonts = new Map<string, { family: string; weight: number }>();
  for (const { config } of WORDSEARCH_TEMPLATES) {
    const family = config.text?.fontFamily;
    if (!family) continue;
    const weight = config.text?.fontWeight ?? 400;
    fonts.set(`${family}:${weight}`, { family, weight });
    if (config.highlight) loadBrush(config.highlight.style).catch(ignore);
  }
  for (const font of fonts.values()) {
    fontEngine.loadFont(font).catch(ignore);
    ensureCssFontFace(font.family, font.weight).catch(ignore);
  }
}

/**
 * Bakes a template into the shared content cache before it is inserted (hover / focus / press),
 * so the new canvas item finds it cached, or joins the bake already in flight.
 */
export function prebakeWordsearchTemplate(templateId: string): void {
  loadWordsearchContent(createWordsearchLayerFromTemplate(PREBAKE_BOX, templateId)).catch(ignore);
}
