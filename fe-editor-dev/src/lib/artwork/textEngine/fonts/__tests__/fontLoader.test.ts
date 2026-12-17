import { beforeEach, describe, expect, it, vi } from 'vitest';
import { registerFont } from '@/stores/artwork/fontRegistryStore';
import { pickFace } from '@makeit-pod/core/artwork/engines/font/pickFace';
import { browserFontProvider } from '../fontLoader';

const whenArtworkUserFontsLoaded = vi.hoisted(() => vi.fn());
const search = vi.hoisted(() => vi.fn());
const registerCatalogFont = vi.hoisted(() => vi.fn());

vi.mock('../providers/fontBackend', () => ({ whenArtworkUserFontsLoaded }));

vi.mock('../providers/fontCatalogProvider', () => ({
  fontsourceCatalogProvider: { search },
  registerCatalogFont,
}));

/** What the engine does with a provider: resolve the family, pick the face, load its file. */
async function loadFontFile(family: string, weight: number): Promise<ArrayBuffer | null> {
  const entry = await browserFontProvider.resolveEntry(family);
  return entry ? browserFontProvider.loadFace(pickFace(entry, weight)) : null;
}

describe('browserFontProvider', () => {
  beforeEach(() => {
    whenArtworkUserFontsLoaded.mockReset().mockResolvedValue(undefined);
    search.mockReset().mockResolvedValue([]);
    registerCatalogFont.mockReset();
  });

  it('waits for the artwork user fonts before resolving an unregistered family', async () => {
    const buffer = new ArrayBuffer(8);
    whenArtworkUserFontsLoaded.mockImplementation(async () => {
      registerFont({
        family: 'Uploaded After Reload',
        origin: 'user',
        category: 'other',
        isVariable: false,
        weights: [400],
        faces: [{ weight: 400, buffer }],
      });
    });

    const loaded = await loadFontFile('Uploaded After Reload', 400);

    expect(loaded).toBe(buffer);
    expect(search).not.toHaveBeenCalled();
  });

  it('resolves a catalog family without waiting for a slow user font list', async () => {
    vi.useFakeTimers();
    whenArtworkUserFontsLoaded.mockReturnValue(new Promise(() => {}));
    const buffer = new ArrayBuffer(8);
    search.mockResolvedValue([{ family: 'Catalog Family' }]);
    registerCatalogFont.mockImplementation(() =>
      registerFont({
        family: 'Catalog Family',
        origin: 'remote',
        category: 'other',
        isVariable: false,
        weights: [400],
        faces: [{ weight: 400, buffer }],
      }),
    );

    const pending = loadFontFile('Catalog Family', 400);
    await vi.advanceTimersByTimeAsync(1000);
    const loaded = await pending;
    vi.useRealTimers();

    expect(loaded).toBe(buffer);
  });

  it('surfaces a catalog lookup failure instead of reporting the family as unknown', async () => {
    search.mockRejectedValue(new Error('offline'));

    const failure = await loadFontFile('Unreachable Family', 400).catch((error: unknown) => error);

    expect(failure).toMatchObject({ message: 'offline' });
  });

  it('resolves no entry when no source knows the family', async () => {
    await expect(browserFontProvider.resolveEntry('Missing Family')).resolves.toBeNull();
    expect(search).toHaveBeenCalledWith('Missing Family');
  });
});
