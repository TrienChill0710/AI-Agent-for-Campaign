import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { LibraryAssetChoice } from '@/hooks/artwork/editor/useLibraryAssetItems';
import { assignChooserAsset } from '@/lib/artwork/assignChooserAsset';
import { createDefaultArtworkVectorLayer } from '@makeit-pod/core/artwork/layers/vector/defaults';
import { createDefaultArtworkImageLayer } from '@makeit-pod/core/artwork/layers/image/defaults';
import type { ArtworkVectorLayer } from '@makeit-pod/core/artwork/layers/vector/schema';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import type { ArtworkImageLayer } from '@makeit-pod/core/artwork/layers/image/schema';
import { DEFAULT_LAYOUT_BACKGROUND } from '@makeit-pod/core/artwork/model/layoutDefaults';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';

const toast = vi.hoisted(() => ({ danger: vi.fn(), success: vi.fn(), warn: vi.fn() }));
const inspectVectorSource = vi.hoisted(() => vi.fn());
const inspectImageSource = vi.hoisted(() => vi.fn());

vi.mock('@/components/system/Toast/Toast', () => ({ default: toast }));
vi.mock('@/lib/artwork/vectorSource', () => ({ inspectVectorSource }));
vi.mock('@/lib/artwork/imageSource', () => ({ inspectImageSource }));

const LAYOUT_ID = 'layout-1';
const VECTOR_ID = 'vector-1';
const IMAGE_ID = 'image-1';

function layout(layers: ArtworkLayoutItem['layers']): ArtworkLayoutItem {
  return {
    id: LAYOUT_ID,
    name: LAYOUT_ID,
    xCoordinate: 0,
    yCoordinate: 0,
    width: 500,
    height: 500,
    zCoordinate: 1,
    hidden: false,
    locked: false,
    background: { ...DEFAULT_LAYOUT_BACKGROUND },
    layers,
  };
}

function choice(overrides: Partial<LibraryAssetChoice> = {}): LibraryAssetChoice {
  return {
    id: 11,
    name: 'Star',
    src: 'https://cdn.test/star.svg',
    libraryId: 3,
    libraryName: 'Shapes',
    collectionId: 7,
    collectionName: 'Basics',
    ...overrides,
  };
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((r) => {
    resolve = r;
  });
  return { promise, resolve };
}

const store = () => useArtworkEditorStore.getState();

function findLayer<T>(id: string): T {
  const layer = store()
    .layoutItems.find((item) => item.id === LAYOUT_ID)
    ?.layers?.find((l) => (l as { id?: string }).id === id);
  if (!layer) throw new Error(`layer ${id} not found`);
  return layer as T;
}

const vectorLayer = () => findLayer<ArtworkVectorLayer>(VECTOR_ID);
const imageLayer = () => findLayer<ArtworkImageLayer>(IMAGE_ID);

beforeEach(() => {
  toast.danger.mockReset();
  inspectVectorSource.mockReset().mockResolvedValue({ size: { width: 300, height: 150 } });
  inspectImageSource.mockReset().mockResolvedValue({ width: 640, height: 480 });
  store().hydrate({
    layoutItems: [
      layout([
        createDefaultArtworkVectorLayer({
          id: VECTOR_ID,
          x: 10,
          y: 10,
          zCoordinate: 1,
          src: 'https://cdn.test/old.svg',
          config: { placeholderNote: 'keep' },
        }),
        { ...createDefaultArtworkImageLayer({ x: 0, y: 0, zCoordinate: 2 }), id: IMAGE_ID },
      ]),
    ],
    activeLayoutId: LAYOUT_ID,
    selectedLayoutIds: [LAYOUT_ID],
  });
});

describe('assignChooserAsset image', () => {
  it('applies the image source and dynamic config and commits', async () => {
    const pastBefore = store().past.length;

    const applied = await assignChooserAsset(
      { kind: 'image', layoutId: LAYOUT_ID, layerId: IMAGE_ID },
      choice({ src: 'https://cdn.test/photo.png', name: 'Photo' }),
    );

    expect(applied).toBe(true);
    expect(inspectImageSource).toHaveBeenCalledWith('https://cdn.test/photo.png');
    expect(imageLayer()).toMatchObject({
      src: 'https://cdn.test/photo.png',
      assetId: 11,
      naturalWidth: 640,
      naturalHeight: 480,
      config: {
        name: 'Photo',
        customDynamicImage: true,
        library: { id: 3, name: 'Shapes', collectionId: 7, collection: 'Basics', clipart: 'Photo' },
      },
    });
    expect(store().past).toHaveLength(pastBefore + 1);
  });

  it('clears the selected collections when the asset comes from another library', async () => {
    await assignChooserAsset(
      { kind: 'image', layoutId: LAYOUT_ID, layerId: IMAGE_ID },
      choice({ src: 'https://cdn.test/a.png', libraryId: 3 }),
    );
    store().updateLayerBounds(LAYOUT_ID, IMAGE_ID, {
      config: { ...imageLayer().config, selectedCollections: [7, 8] },
    });

    await assignChooserAsset(
      { kind: 'image', layoutId: LAYOUT_ID, layerId: IMAGE_ID },
      choice({ src: 'https://cdn.test/b.png', libraryId: 3, collectionId: 9 }),
    );
    expect(imageLayer().config?.selectedCollections).toEqual([7, 8]);

    await assignChooserAsset(
      { kind: 'image', layoutId: LAYOUT_ID, layerId: IMAGE_ID },
      choice({ src: 'https://cdn.test/c.png', libraryId: 4, libraryName: 'Other' }),
    );
    expect(imageLayer().config?.selectedCollections).toEqual([]);
    expect(imageLayer().config?.library).toMatchObject({ id: 4, name: 'Other' });
  });

  it('returns false when the target is not an image layer', async () => {
    const applied = await assignChooserAsset(
      { kind: 'image', layoutId: LAYOUT_ID, layerId: VECTOR_ID },
      choice(),
    );

    expect(applied).toBe(false);
    expect(vectorLayer().src).toBe('https://cdn.test/old.svg');
  });

  it('returns false when the choice has no source', async () => {
    const applied = await assignChooserAsset(
      { kind: 'image', layoutId: LAYOUT_ID, layerId: IMAGE_ID },
      choice({ src: '' }),
    );

    expect(applied).toBe(false);
    expect(imageLayer().config).toBeUndefined();
  });
});

describe('assignChooserAsset vector', () => {
  it('replaces the vector source with its intrinsic size and library config', async () => {
    const pastBefore = store().past.length;

    const applied = await assignChooserAsset(
      { kind: 'vector', layoutId: LAYOUT_ID, layerId: VECTOR_ID },
      choice({ isMonochrome: true }),
    );

    expect(applied).toBe(true);
    expect(inspectVectorSource).toHaveBeenCalledWith('https://cdn.test/star.svg');
    expect(vectorLayer()).toMatchObject({
      src: 'https://cdn.test/star.svg',
      naturalWidth: 300,
      naturalHeight: 150,
      isMonochrome: true,
      config: {
        placeholderNote: 'keep',
        name: 'Star',
        library: { id: 3, name: 'Shapes', collectionId: 7, collection: 'Basics', clipart: 'Star' },
      },
    });
    expect(store().past).toHaveLength(pastBefore + 1);
  });

  it("keeps the library vector's id and drops the previous source's ids", async () => {
    store().updateLayerBounds(LAYOUT_ID, VECTOR_ID, { artworkAssetId: 99 });

    await assignChooserAsset({ kind: 'vector', layoutId: LAYOUT_ID, layerId: VECTOR_ID }, choice());

    expect(vectorLayer().assetId).toBe(11);
    expect(vectorLayer().artworkAssetId).toBeUndefined();
  });

  it('falls back to the layer size when the intrinsic size is unknown', async () => {
    inspectVectorSource.mockResolvedValue({ size: null });
    const { width, height } = vectorLayer();

    await assignChooserAsset({ kind: 'vector', layoutId: LAYOUT_ID, layerId: VECTOR_ID }, choice());

    expect(vectorLayer()).toMatchObject({ naturalWidth: width, naturalHeight: height });
    expect(vectorLayer().isMonochrome).toBe(false);
  });

  it('returns false and warns when the source is not renderable', async () => {
    inspectVectorSource.mockResolvedValue(null);
    const pastBefore = store().past.length;

    const applied = await assignChooserAsset(
      { kind: 'vector', layoutId: LAYOUT_ID, layerId: VECTOR_ID },
      choice(),
    );

    expect(applied).toBe(false);
    expect(toast.danger).toHaveBeenCalledTimes(1);
    expect(vectorLayer().src).toBe('https://cdn.test/old.svg');
    expect(store().past).toHaveLength(pastBefore);
  });

  it('returns false when the target is not a vector layer', async () => {
    const applied = await assignChooserAsset(
      { kind: 'vector', layoutId: LAYOUT_ID, layerId: IMAGE_ID },
      choice(),
    );

    expect(applied).toBe(false);
    expect(inspectVectorSource).not.toHaveBeenCalled();
  });

  it('keeps config written while the source was still loading', async () => {
    const size = deferred<{ size: { width: number; height: number } }>();
    inspectVectorSource.mockReturnValue(size.promise);

    const pending = assignChooserAsset(
      { kind: 'vector', layoutId: LAYOUT_ID, layerId: VECTOR_ID },
      choice(),
    );
    await vi.waitFor(() => expect(inspectVectorSource).toHaveBeenCalled());
    store().updateLayerBounds(LAYOUT_ID, VECTOR_ID, {
      config: { ...vectorLayer().config, addedWhilePending: true },
    });
    size.resolve({ size: { width: 40, height: 40 } });

    expect(await pending).toBe(true);
    expect(vectorLayer().config).toMatchObject({
      placeholderNote: 'keep',
      addedWhilePending: true,
      name: 'Star',
      library: { clipart: 'Star' },
    });
  });

  it('lets the latest click win when two assignments race', async () => {
    const first = deferred<{ size: { width: number; height: number } }>();
    const second = deferred<{ size: { width: number; height: number } }>();
    inspectVectorSource.mockImplementation((src: string) =>
      src.endsWith('first.svg') ? first.promise : second.promise,
    );

    const target = { kind: 'vector' as const, layoutId: LAYOUT_ID, layerId: VECTOR_ID };
    const firstCall = assignChooserAsset(
      target,
      choice({ src: 'https://cdn.test/first.svg', name: 'First' }),
    );
    const secondCall = assignChooserAsset(
      target,
      choice({ src: 'https://cdn.test/second.svg', name: 'Second' }),
    );
    await vi.waitFor(() => expect(inspectVectorSource).toHaveBeenCalledTimes(2));

    second.resolve({ size: { width: 20, height: 20 } });
    expect(await secondCall).toBe(true);
    first.resolve({ size: { width: 10, height: 10 } });
    expect(await firstCall).toBe(false);

    expect(vectorLayer()).toMatchObject({
      src: 'https://cdn.test/second.svg',
      naturalWidth: 20,
      config: { name: 'Second' },
    });
  });

  it('drops a stale assignment that resolves before the latest one', async () => {
    const first = deferred<{ size: { width: number; height: number } }>();
    const second = deferred<{ size: { width: number; height: number } }>();
    inspectVectorSource.mockImplementation((src: string) =>
      src.endsWith('first.svg') ? first.promise : second.promise,
    );

    const target = { kind: 'vector' as const, layoutId: LAYOUT_ID, layerId: VECTOR_ID };
    const firstCall = assignChooserAsset(
      target,
      choice({ src: 'https://cdn.test/first.svg', name: 'First' }),
    );
    const secondCall = assignChooserAsset(
      target,
      choice({ src: 'https://cdn.test/second.svg', name: 'Second' }),
    );
    await vi.waitFor(() => expect(inspectVectorSource).toHaveBeenCalledTimes(2));

    first.resolve({ size: { width: 10, height: 10 } });
    expect(await firstCall).toBe(false);
    expect(vectorLayer().src).toBe('https://cdn.test/old.svg');

    second.resolve({ size: { width: 20, height: 20 } });
    expect(await secondCall).toBe(true);
    expect(vectorLayer()).toMatchObject({ src: 'https://cdn.test/second.svg', naturalWidth: 20 });
  });
});

describe('assignChooserAsset color', () => {
  it('sets the fill and the fill library config and commits', async () => {
    const pastBefore = store().past.length;

    const applied = await assignChooserAsset(
      { kind: 'color', layoutId: LAYOUT_ID, layerId: VECTOR_ID },
      choice({
        id: 5,
        name: 'Coral',
        src: '',
        fill: { hex: '#ff7f50', alpha: 80 },
        libraryName: 'Palette',
        collectionName: 'Warm',
      }),
    );

    expect(applied).toBe(true);
    expect(vectorLayer()).toMatchObject({
      fill: { hex: '#ff7f50', alpha: 80 },
      config: {
        placeholderNote: 'keep',
        fillLibrary: { id: 5, name: 'Palette', collection: 'Warm', color: 'Coral' },
      },
    });
    expect(store().past).toHaveLength(pastBefore + 1);
  });

  it('returns false without a fill', async () => {
    const applied = await assignChooserAsset(
      { kind: 'color', layoutId: LAYOUT_ID, layerId: VECTOR_ID },
      choice({ src: '' }),
    );

    expect(applied).toBe(false);
    expect(vectorLayer().fill).toBeUndefined();
  });

  it('returns false when the layer is missing or not a vector', async () => {
    const fill = { hex: '#000000' };

    expect(
      await assignChooserAsset(
        { kind: 'color', layoutId: LAYOUT_ID, layerId: 'missing' },
        choice({ fill }),
      ),
    ).toBe(false);
    expect(
      await assignChooserAsset(
        { kind: 'color', layoutId: LAYOUT_ID, layerId: IMAGE_ID },
        choice({ fill }),
      ),
    ).toBe(false);
  });
});
