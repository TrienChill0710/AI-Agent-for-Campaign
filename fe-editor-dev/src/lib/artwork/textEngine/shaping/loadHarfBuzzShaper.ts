import { createHarfBuzzShaper, type Shaper } from '@makeit-pod/core/artwork/engines/font/shaper';

let shaperPromise: Promise<Shaper> | null = null;

/**
 * Loads the HarfBuzz wasm on first use (≈180 KB gzip) and keeps one shaper for
 * the session. A failed load is not cached, so the next call retries.
 */
export function loadHarfBuzzShaper(): Promise<Shaper> {
  shaperPromise ??= import('harfbuzzjs')
    .then((hb) => createHarfBuzzShaper(hb))
    .catch((error: unknown) => {
      shaperPromise = null;
      throw error;
    });
  return shaperPromise;
}
