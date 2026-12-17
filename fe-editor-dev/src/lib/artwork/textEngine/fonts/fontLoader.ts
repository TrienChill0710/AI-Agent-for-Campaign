import { getFontEntry, useFontRegistryStore } from '@/stores/artwork/fontRegistryStore';
import { forgetFontBuffer, loadFontBuffer } from './fontBufferCache';
import { whenArtworkUserFontsLoaded } from './providers/fontBackend';
import {
  type CatalogFont,
  fontsourceCatalogProvider,
  registerCatalogFont,
  registerCatalogItalic,
} from './providers/fontCatalogProvider';
import { uprightFamilyOf } from './italicFamily';
import { hasFaceSourceChanged, pickFace } from '@makeit-pod/core/artwork/engines/font/pickFace';
import type { FontProvider } from '@makeit-pod/core/artwork/engines/font/provider';
import type { FontEntry, ResolvedFontFace } from '@makeit-pod/core/artwork/engines/font/types';

const USER_FONTS_GRACE_MS = 1000;

function waitForUserFonts(limitMs: number): Promise<boolean> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(false), limitMs);
    void whenArtworkUserFontsLoaded().then(() => {
      clearTimeout(timer);
      resolve(true);
    });
  });
}

async function findCatalogFont(family: string): Promise<CatalogFont | undefined> {
  const matches = await fontsourceCatalogProvider
    .search(family)
    .catch(() => fontsourceCatalogProvider.search(family));
  return matches.find((font) => font.family === family);
}

async function ensureFontRegistered(family: string): Promise<void> {
  if (getFontEntry(family)) return;
  const userFontsLoaded = await waitForUserFonts(USER_FONTS_GRACE_MS);
  if (getFontEntry(family)) return;

  let lookupError: unknown;
  const match = await findCatalogFont(family).catch((error) => {
    lookupError = error;
    return undefined;
  });
  if (match) {
    registerCatalogFont(match);
    return;
  }
  if (!userFontsLoaded) await whenArtworkUserFontsLoaded();
  if (getFontEntry(family)) return;
  const upright = uprightFamilyOf(family);
  const uprightMatch = upright ? await findCatalogFont(upright).catch(() => undefined) : undefined;
  if (uprightMatch) {
    registerCatalogItalic(uprightMatch, family);
    return;
  }
  if (lookupError) throw lookupError;
}

function resolveFace(family: string, weight: number): ResolvedFontFace {
  const entry = getFontEntry(family);
  if (!entry) throw new Error(`Font family is not registered: ${family}`);
  return pickFace(entry, weight);
}

async function fetchFaceBuffer(face: ResolvedFontFace): Promise<ArrayBuffer> {
  if (face.buffer) return face.buffer;
  if (!face.url) {
    throw new Error(`Font face has no source: ${face.family}:${face.resolvedWeight}`);
  }
  return loadFontBuffer(face.url);
}

/**
 * The editor's fonts: built-in, the artwork's uploaded fonts and the Fontsource catalog,
 * registered on first use. A family no source knows resolves to `null`; a failed catalog
 * lookup rejects instead, so a network error is not mistaken for a missing family.
 */
export const browserFontProvider: FontProvider = {
  async resolveEntry(family) {
    await ensureFontRegistered(family);
    return getFontEntry(family) ?? null;
  },
  loadFace: fetchFaceBuffer,
};

const cssFaceCache = new Map<string, Promise<void>>();
const loadedCssFaces = new Map<string, FontFace>();

function cacheKeyWeight(key: string): number {
  return Number(key.slice(key.lastIndexOf(':') + 1));
}

function forgetStaleCssFaces(previous: FontEntry, next: FontEntry | undefined): void {
  const prefix = `${previous.family}:`;
  for (const key of [...cssFaceCache.keys()]) {
    if (!key.startsWith(prefix)) continue;
    if (!hasFaceSourceChanged(previous, next, cacheKeyWeight(key))) continue;
    cssFaceCache.delete(key);
    const fontFace = loadedCssFaces.get(key);
    if (fontFace) document.fonts.delete(fontFace);
    loadedCssFaces.delete(key);
  }
}

useFontRegistryStore.subscribe((state, previous) => {
  if (state.entries === previous.entries) return;
  for (const entry of Object.values(previous.entries)) {
    const next = state.entries[entry.family];
    if (next === entry) continue;
    forgetStaleCssFaces(entry, next);
    if (next || entry.origin !== 'user') continue;
    for (const face of entry.faces) {
      if (face.url) forgetFontBuffer(face.url);
    }
  }
});

export async function ensureCssFontFace(family: string, weight: number): Promise<void> {
  await ensureFontRegistered(family);
  const entry = getFontEntry(family);
  if (!entry) return;
  if (typeof document === 'undefined' || !('fonts' in document)) return;

  if (entry.origin === 'builtin') {
    const resolvedWeight = resolveFace(family, weight).resolvedWeight;
    const key = `${family}:${resolvedWeight}`;
    const cached = cssFaceCache.get(key);
    if (cached) return cached;
    const next = document.fonts
      .load(`${resolvedWeight} 1em "${family}"`)
      .then(() => {})
      .catch((error) => {
        cssFaceCache.delete(key);
        throw error;
      });
    cssFaceCache.set(key, next);
    return next;
  }

  const face = resolveFace(family, weight);
  const key = `${family}:${face.resolvedWeight}`;
  const cached = cssFaceCache.get(key);
  if (cached) return cached;

  const load = async (isCurrent: () => boolean): Promise<void> => {
    const buffer = await fetchFaceBuffer(face);
    const descriptor = entry.isVariable
      ? { weight: `${entry.minWeight ?? 100} ${entry.maxWeight ?? 900}` }
      : { weight: String(face.resolvedWeight) };
    const fontFace = new FontFace(family, buffer, descriptor);
    await fontFace.load();
    if (!isCurrent()) return;
    document.fonts.add(fontFace);
    loadedCssFaces.set(key, fontFace);
  };

  const next: Promise<void> = load(() => cssFaceCache.get(key) === next).catch((error) => {
    if (cssFaceCache.get(key) === next) cssFaceCache.delete(key);
    throw error;
  });

  cssFaceCache.set(key, next);
  return next;
}
