import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getFontEntry, registerFont } from '@/stores/artwork/fontRegistryStore';
import { createBrowserFontEngine } from '../browserFontEngine';

const resolveEntry = vi.hoisted(() => vi.fn());
const loadFace = vi.hoisted(() => vi.fn());
const reportMissingFont = vi.hoisted(() => vi.fn());

vi.mock('@/lib/artwork/textEngine/fonts/fontLoader', () => ({
  browserFontProvider: { resolveEntry, loadFace },
  ensureCssFontFace: vi.fn().mockResolvedValue(undefined),
}));

vi.mock('@/lib/artwork/textEngine/fonts/missingFontNotice', () => ({ reportMissingFont }));

vi.mock('@/lib/artwork/textEngine/shaping/loadHarfBuzzShaper', () => ({
  loadHarfBuzzShaper: () => Promise.reject(new Error('no wasm in tests')),
}));

vi.mock('opentype.js/dist/opentype.mjs', () => ({
  parse: () => ({ unitsPerEm: 1000, ascender: 800, descender: -200 }),
}));

describe('createBrowserFontEngine', () => {
  beforeEach(() => {
    reportMissingFont.mockReset();
    resolveEntry
      .mockReset()
      .mockImplementation(async (family: string) => getFontEntry(family) ?? null);
    loadFace.mockReset().mockResolvedValue(new ArrayBuffer(8));
  });

  it('renders an unknown family with the fallback font, then reloads once it registers', async () => {
    const engine = createBrowserFontEngine();

    const fallback = await engine.loadFont({ family: 'Missing Family', weight: 400 });
    expect(fallback.family).toBe('Inter');
    expect(reportMissingFont).toHaveBeenCalledWith('Missing Family', 'Inter');

    registerFont({
      family: 'Missing Family',
      origin: 'user',
      category: 'other',
      isVariable: false,
      weights: [400],
      faces: [{ weight: 400, url: 'https://cdn/missing.ttf' }],
    });

    const resolved = await engine.loadFont({ family: 'Missing Family', weight: 400 });
    expect(resolved.family).toBe('Missing Family');
  });

  it('does not fall back when the font file itself fails to load', async () => {
    loadFace.mockRejectedValue(new Error('network'));
    const engine = createBrowserFontEngine();

    await expect(engine.loadFont({ family: 'Inter', weight: 400 })).rejects.toThrow('network');
    expect(reportMissingFont).not.toHaveBeenCalled();
  });

  it('does not fall back when the family lookup fails', async () => {
    resolveEntry.mockRejectedValue(new Error('offline'));
    const engine = createBrowserFontEngine();

    await expect(engine.loadFont({ family: 'Georgia', weight: 400 })).rejects.toThrow('offline');
  });
});
