import {
  createFontEngine,
  type FontEngine,
} from '@makeit-pod/core/artwork/engines/font/fontEngine';
import { hasFaceSourceChanged } from '@makeit-pod/core/artwork/engines/font/pickFace';
import { browserFontProvider, ensureCssFontFace } from '@/lib/artwork/textEngine/fonts/fontLoader';
import { reportMissingFont } from '@/lib/artwork/textEngine/fonts/missingFontNotice';
import { loadHarfBuzzShaper } from '@/lib/artwork/textEngine/shaping/loadHarfBuzzShaper';
import { useFontRegistryStore } from '@/stores/artwork/fontRegistryStore';

/**
 * The editor's font engine: the shared core engine over the browser's fonts, with
 * HarfBuzz loaded lazily, a notice when a family is missing, and fonts reloaded when the
 * registry swaps a family's file (e.g. a user upload replacing the fallback).
 */
export function createBrowserFontEngine(): FontEngine {
  const engine = createFontEngine({
    provider: browserFontProvider,
    shaper: loadHarfBuzzShaper,
    onMissingFamily: (family, fallbackFamily) => void reportMissingFont(family, fallbackFamily),
  });

  useFontRegistryStore.subscribe((state, previous) => {
    if (state.entries === previous.entries) return;
    engine.forget((family, weight) => {
      const before = previous.entries[family];
      const after = state.entries[family];
      if (before === after) return false;
      return !before || hasFaceSourceChanged(before, after, weight);
    });
  });

  return {
    loadFont: engine.loadFont,
    peekLoadedFont: engine.peekLoadedFont,
    async layoutText(input) {
      await engine.loadFont(input.font);
      // The DOM text editor draws with CSS fonts; have the face ready before it shows.
      await ensureCssFontFace(input.font.family, input.font.weight).catch(() => {});
      return engine.layoutText(input);
    },
  };
}
