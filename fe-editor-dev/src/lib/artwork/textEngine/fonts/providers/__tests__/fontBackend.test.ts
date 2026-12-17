import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  getFontEntry,
  registerFont,
  replaceUserFonts,
  useFontRegistryStore,
} from '@/stores/artwork/fontRegistryStore';
import {
  fontBackend,
  forgetUserFontAssets,
  listUserFontAssetIds,
  loadArtworkUserFonts,
  registerUploadedFonts,
  registerUserFont,
  type UserFont,
} from '../fontBackend';

const listAssets = vi.hoisted(() => vi.fn());
const uploadAssets = vi.hoisted(() => vi.fn());
const stageFiles = vi.hoisted(() => vi.fn());

vi.mock('@/lib/api/sdk.gen', () => ({
  ArtworkAssets: {
    artworkAssetsControllerList: listAssets,
    uploadArtworkAssets: uploadAssets,
  },
}));

vi.mock('@/lib/services/upload.service', () => ({ stageFiles }));

const staged = (files: File[]) =>
  files.map((file) => ({ fileName: file.name, key: `media/1/font/${file.name}` }));

const searchCatalog = vi.hoisted(() => vi.fn());

vi.mock('../fontCatalogProvider', () => ({
  fontsourceCatalogProvider: { search: searchCatalog },
  registerCatalogFont: (font: { family: string }) =>
    registerFont({
      family: font.family,
      origin: 'remote',
      category: 'other',
      isVariable: false,
      weights: [400, 700],
      faces: [
        { weight: 400, url: 'https://catalog/400.ttf' },
        { weight: 700, url: 'https://catalog/700.ttf' },
      ],
    }),
}));

vi.mock('opentype.js/dist/opentype.mjs', () => ({
  parse: (buffer: ArrayBuffer) => {
    const { family, weight, subfamily } = JSON.parse(new TextDecoder().decode(buffer));
    return {
      names: { fontFamily: { en: family }, fontSubfamily: { en: subfamily } },
      tables: { os2: { usWeightClass: weight } },
    };
  },
}));

function makeFontFile(name: string, family: string, weight: number, subfamily = 'Regular'): File {
  const content = JSON.stringify({ family, weight, subfamily });
  const file = new File([content], name);
  Object.defineProperty(file, 'arrayBuffer', {
    value: async () => new TextEncoder().encode(content).buffer,
  });
  return file;
}

function makeFont(
  family: string,
  weight: number,
  url = `https://cdn/${family}-${weight}.ttf`,
  assetId?: number,
) {
  return {
    family,
    category: 'other',
    weights: [weight],
    isVariable: false,
    url,
    assetId,
  } as UserFont;
}

function makeAsset(id: number, name: string, createdAt: string) {
  return {
    id,
    name,
    contentHash: '',
    createdAt,
    media: { fileUrl: `https://cdn/${name}.ttf`, fileName: `${name}.ttf` },
  };
}

function listResponse(assets: unknown[]) {
  return { data: { data: { data: assets, pagination: {} } } };
}

describe('registerUserFont', () => {
  beforeEach(() => replaceUserFonts([]));

  it('merges static weights uploaded under the same family', () => {
    registerUserFont(makeFont('Roboto', 400));
    registerUserFont(makeFont('Roboto', 700));

    const entry = getFontEntry('Roboto');
    expect(entry?.weights).toEqual([400, 700]);
    expect(entry?.faces.map((face) => face.url)).toEqual([
      'https://cdn/Roboto-400.ttf',
      'https://cdn/Roboto-700.ttf',
    ]);
  });

  it('keeps the entry untouched when the same font is registered again', () => {
    registerUserFont(makeFont('Roboto', 400));
    const before = getFontEntry('Roboto');

    registerUserFont(makeFont('Roboto', 400));

    expect(getFontEntry('Roboto')).toBe(before);
  });

  it('never overrides a builtin family', () => {
    const entry = registerUserFont(makeFont('Inter', 400));

    expect(entry.origin).toBe('builtin');
    expect(getFontEntry('Inter')?.origin).toBe('builtin');
  });
});

describe('loadArtworkUserFonts', () => {
  beforeEach(async () => {
    listAssets.mockReset().mockResolvedValue(listResponse([]));
    await loadArtworkUserFonts(null);
    replaceUserFonts([]);
  });

  it('drops the previous artwork fonts when another artwork opens', async () => {
    await loadArtworkUserFonts(1);
    registerUserFont(makeFont('Only In Artwork One', 400));

    await loadArtworkUserFonts(2);

    expect(getFontEntry('Only In Artwork One')).toBeUndefined();
  });

  it('reuses a fresh list instead of refetching', async () => {
    await loadArtworkUserFonts(1);
    await loadArtworkUserFonts(1);

    expect(listAssets).toHaveBeenCalledTimes(1);
  });

  it('keeps fonts uploaded while a list refresh is still in flight', async () => {
    vi.useFakeTimers();
    await loadArtworkUserFonts(1);
    vi.advanceTimersByTime(6 * 60 * 1000);
    let resolveList: (value: unknown) => void = () => {};
    listAssets.mockReturnValue(new Promise((resolve) => (resolveList = resolve)));

    const refresh = loadArtworkUserFonts(1);
    registerUploadedFonts(1, [makeFont('Uploaded Mid Refresh', 400)]);
    resolveList(listResponse([]));
    await refresh;
    vi.useRealTimers();

    expect(getFontEntry('Uploaded Mid Refresh')).toBeDefined();
  });

  it('keeps registered fonts and retries when a listed font fails to download', async () => {
    vi.useFakeTimers();
    const fetchMock = vi.fn(async (url: string) => {
      if (url !== 'https://cdn/Roboto-400.ttf') throw new Error('network');
      const body = JSON.stringify({ family: 'Roboto', weight: 400, subfamily: 'Regular' });
      return { ok: true, arrayBuffer: async () => new TextEncoder().encode(body).buffer };
    });
    vi.stubGlobal('fetch', fetchMock);
    await loadArtworkUserFonts(1);
    registerUserFont(makeFont('Already Registered', 400));
    registerUserFont(makeFont('Roboto', 400));
    registerUserFont(makeFont('Roboto', 700));
    vi.advanceTimersByTime(6 * 60 * 1000);
    listAssets.mockResolvedValue(
      listResponse([
        {
          id: 2,
          name: 'roboto',
          contentHash: '',
          createdAt: '2026-01-02',
          media: { fileUrl: 'https://cdn/Roboto-400.ttf', fileName: 'Roboto-400.ttf' },
        },
        {
          id: 1,
          name: 'flaky',
          contentHash: '',
          createdAt: '2026-01-01',
          media: { fileUrl: 'https://cdn/flaky.ttf', fileName: 'flaky.ttf' },
        },
      ]),
    );

    const refresh = loadArtworkUserFonts(1);
    await vi.advanceTimersByTimeAsync(2000);
    await refresh;

    expect(fetchMock).toHaveBeenCalledTimes(4);
    expect(getFontEntry('Already Registered')).toBeDefined();
    expect(getFontEntry('Roboto')?.weights).toEqual([400, 700]);

    listAssets.mockClear();
    await vi.advanceTimersByTimeAsync(5000);
    expect(listAssets).toHaveBeenCalledTimes(1);

    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('removes fonts deleted on the server unless a layer still uses them', async () => {
    vi.useFakeTimers();
    await loadArtworkUserFonts(1);
    registerUserFont(makeFont('Deleted Unused', 400));
    registerUserFont(makeFont('Deleted In Use', 400));

    vi.advanceTimersByTime(6 * 60 * 1000);
    await loadArtworkUserFonts(1, (family) => family === 'Deleted In Use');
    vi.useRealTimers();

    expect(getFontEntry('Deleted Unused')).toBeUndefined();
    expect(getFontEntry('Deleted In Use')).toBeDefined();
  });
});

describe('forgetUserFontAssets', () => {
  beforeEach(async () => {
    listAssets.mockReset().mockResolvedValue(listResponse([]));
    await loadArtworkUserFonts(null);
    replaceUserFonts([]);
    await loadArtworkUserFonts(1);
  });

  it('lists the distinct asset ids behind an uploaded family', () => {
    registerUserFont(makeFont('Roboto', 400, undefined, 10));
    registerUserFont(makeFont('Roboto', 700, undefined, 11));
    registerUserFont({ ...makeFont('Inter', 400, undefined, 12) });

    expect(listUserFontAssetIds('Roboto')).toEqual([10, 11]);
    expect(listUserFontAssetIds('Inter')).toEqual([]);
    expect(listUserFontAssetIds('Missing')).toEqual([]);
  });

  it('unregisters the family once every face asset is gone', () => {
    registerUserFont(makeFont('Roboto', 400, undefined, 10));
    registerUserFont(makeFont('Roboto', 700, undefined, 11));

    forgetUserFontAssets('Roboto', [10]);
    expect(getFontEntry('Roboto')?.weights).toEqual([700]);

    forgetUserFontAssets('Roboto', [11]);
    expect(getFontEntry('Roboto')).toBeUndefined();
  });

  it('never removes a builtin family', () => {
    forgetUserFontAssets('Inter', [1]);

    expect(getFontEntry('Inter')?.origin).toBe('builtin');
  });

  it('does not resurrect a deleted upload from the session or a stale list', async () => {
    vi.useFakeTimers();
    registerUploadedFonts(1, [makeFont('Gone', 400, 'https://cdn/gone.ttf', 20)]);
    vi.advanceTimersByTime(6 * 60 * 1000);
    let resolveList: (value: unknown) => void = () => {};
    listAssets.mockReturnValue(new Promise((resolve) => (resolveList = resolve)));
    const fetchMock = vi.fn(async () => ({
      ok: true,
      arrayBuffer: async () =>
        new TextEncoder().encode(JSON.stringify({ family: 'Gone', weight: 400 })).buffer,
    }));
    vi.stubGlobal('fetch', fetchMock);

    const refresh = loadArtworkUserFonts(1);
    forgetUserFontAssets('Gone', [20]);
    resolveList(listResponse([makeAsset(20, 'gone', '2026-01-01')]));
    await refresh;
    vi.useRealTimers();
    vi.unstubAllGlobals();

    expect(getFontEntry('Gone')).toBeUndefined();
  });
});

describe('fontBackend.uploadFonts', () => {
  beforeEach(async () => {
    listAssets.mockReset().mockResolvedValue(listResponse([]));
    stageFiles.mockReset().mockImplementation(async (_kind, files: File[]) => staged(files));
    uploadAssets
      .mockReset()
      .mockImplementation(async ({ body }: { body: { files: { fileName: string }[] } }) => ({
        data: {
          data: body.files.map((file, index) => ({
            duplicate: false,
            asset: {
              id: index + 1,
              contentHash: '',
              media: { fileUrl: `https://cdn/${file.fileName}` },
            },
          })),
        },
      }));
    searchCatalog.mockReset().mockResolvedValue([]);
    await loadArtworkUserFonts(null);
    useFontRegistryStore.setState((state) => ({
      entries: Object.fromEntries(
        Object.entries(state.entries).filter(([, entry]) => entry.origin === 'builtin'),
      ),
    }));
    await loadArtworkUserFonts(1);
  });

  it('treats a face that is already registered as a duplicate without uploading it', async () => {
    registerUserFont(makeFont('Roboto', 400));
    const bold = makeFontFile('roboto-bold.ttf', 'Roboto', 700);
    const regular = makeFontFile('roboto-regular-v2.ttf', 'Roboto', 400);

    const { uploaded, failed } = await fontBackend.uploadFonts(1, [regular, bold]);

    expect(stageFiles).toHaveBeenCalledWith('font', [bold]);
    expect(uploadAssets).toHaveBeenCalledTimes(1);
    expect(uploadAssets.mock.calls[0][0].body.files).toEqual(staged([bold]));
    expect(uploaded.map(({ duplicate }) => duplicate)).toEqual([true, false]);
    expect(uploaded[0].font.url).toBeUndefined();
    expect(uploaded[1].font.assetId).toBe(1);
    expect(failed).toEqual([]);
  });

  it('does not upload a family the catalog already provides', async () => {
    searchCatalog.mockResolvedValue([{ family: 'Catalog Sans' }]);
    const file = makeFontFile('catalog-sans.ttf', 'Catalog Sans', 400);

    const { uploaded } = await fontBackend.uploadFonts(1, [file]);

    expect(uploadAssets).not.toHaveBeenCalled();
    expect(uploaded).toEqual([expect.objectContaining({ duplicate: true })]);
    expect(getFontEntry('Catalog Sans')?.origin).toBe('remote');
  });

  it('still uploads when the catalog cannot be reached', async () => {
    searchCatalog.mockRejectedValue(new Error('offline'));

    const { uploaded } = await fontBackend.uploadFonts(1, [makeFontFile('a.ttf', 'Any', 400)]);

    expect(uploaded.map(({ duplicate }) => duplicate)).toEqual([false]);
  });

  it('treats an optical-size build of a builtin family as a duplicate', async () => {
    const file = makeFontFile('Inter-Regular.ttf', 'Inter 18pt', 400);

    const { uploaded } = await fontBackend.uploadFonts(1, [file]);

    expect(uploadAssets).not.toHaveBeenCalled();
    expect(uploaded).toEqual([expect.objectContaining({ duplicate: true })]);
    expect(uploaded[0].font.family).toBe('Inter');
  });

  it('reads a bold face declared with a regular weight class as 700', async () => {
    const regular = makeFontFile('mis-regular.ttf', 'Mislabeled', 400);
    const bold = makeFontFile('mis-bold.ttf', 'Mislabeled', 400, 'Bold');

    const { uploaded } = await fontBackend.uploadFonts(1, [regular, bold]);

    expect(uploaded.map(({ duplicate }) => duplicate)).toEqual([false, false]);
    expect(uploaded.map(({ font }) => font.weights)).toEqual([[400], [700]]);
  });

  it('treats the same face picked twice in one selection as a duplicate', async () => {
    const first = makeFontFile('lora-a.ttf', 'Lora', 400);
    const second = makeFontFile('lora-b.ttf', 'Lora', 400);

    const { uploaded } = await fontBackend.uploadFonts(1, [first, second]);

    expect(stageFiles).toHaveBeenCalledWith('font', [first]);
    expect(uploadAssets.mock.calls[0][0].body.files).toEqual(staged([first]));
    expect(uploaded.map(({ duplicate }) => duplicate)).toEqual([false, true]);
  });

  it('reports a duplicate as failed when the face it duplicates failed to upload', async () => {
    uploadAssets.mockRejectedValue(new Error('boom'));
    const first = makeFontFile('lora-a.ttf', 'Lora', 400);
    const second = makeFontFile('lora-b.ttf', 'Lora', 400);

    const { uploaded, failed } = await fontBackend.uploadFonts(1, [first, second]);

    expect(uploaded).toEqual([]);
    expect(failed).toEqual(expect.arrayContaining([first, second]));
  });

  it('skips registration for another artwork and for duplicates without a file', () => {
    expect(registerUploadedFonts(2, [makeFont('Other Artwork', 400)])).toBe(false);
    expect(getFontEntry('Other Artwork')).toBeUndefined();

    const withoutUrl = { ...makeFont('No Url', 400), url: undefined };
    expect(registerUploadedFonts(1, [withoutUrl])).toBe(true);
    expect(getFontEntry('No Url')).toBeUndefined();
  });
});
