import { beforeEach, describe, expect, it, vi } from 'vitest';
import { insertVectorLayer } from '@/lib/artwork/vectorInsertion';
import type { ArtworkVectorLayer } from '@makeit-pod/core/artwork/layers/vector/schema';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { DEFAULT_LAYOUT_BACKGROUND } from '@makeit-pod/core/artwork/model/layoutDefaults';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';

const inspectVectorSource = vi.hoisted(() => vi.fn());

vi.mock('@/components/system/Toast/Toast', () => ({
  default: { danger: vi.fn(), success: vi.fn(), warn: vi.fn() },
}));
vi.mock('@/lib/artwork/vectorSource', () => ({ inspectVectorSource }));

const SRC = 'https://cdn.test/star.svg';

const board: ArtworkLayoutItem = {
  id: 'layout-1',
  name: 'layout-1',
  xCoordinate: 0,
  yCoordinate: 0,
  width: 500,
  height: 500,
  zCoordinate: 1,
  hidden: false,
  locked: false,
  background: { ...DEFAULT_LAYOUT_BACKGROUND },
  layers: [],
};

const insert = (params: Partial<Parameters<typeof insertVectorLayer>[0]>) =>
  insertVectorLayer({
    board,
    viewport: { width: 1000, height: 800 },
    camera: { zoom: 1 },
    ...params,
  });

const layerById = (id: string | null) =>
  useArtworkEditorStore
    .getState()
    .layoutItems.find((item) => item.id === board.id)
    ?.layers?.find((layer) => (layer as { id?: string }).id === id) as
    | ArtworkVectorLayer
    | undefined;

beforeEach(() => {
  inspectVectorSource.mockReset().mockResolvedValue({ size: { width: 300, height: 150 } });
  useArtworkEditorStore.getState().hydrate({
    layoutItems: [{ ...board, layers: [] }],
    activeLayoutId: board.id,
    selectedLayoutIds: [board.id],
  });
});

describe('insertVectorLayer', () => {
  it('inserts a plain vector with the name as config', async () => {
    const id = await insert({ src: SRC, name: 'Star' });

    expect(layerById(id)).toMatchObject({
      src: SRC,
      naturalWidth: 300,
      naturalHeight: 150,
      config: { name: 'Star' },
    });
  });

  it('inserts a dynamic vector carrying the library config', async () => {
    const id = await insert({
      src: SRC,
      kind: 'dynamic-vector',
      name: 'Star',
      isMonochrome: true,
      library: {
        name: 'Star',
        libraryId: 3,
        libraryName: 'Shapes',
        collectionId: 7,
        collectionName: 'Basics',
      },
    });

    expect(layerById(id)).toMatchObject({
      src: SRC,
      isMonochrome: true,
      config: {
        dynamic: true,
        name: 'Star',
        allowUpload: true,
        library: { id: 3, name: 'Shapes', collectionId: 7, collection: 'Basics', clipart: 'Star' },
      },
    });
  });

  it("keeps a library vector's catalog id as the layer's asset id", async () => {
    const id = await insert({ src: SRC, assetId: 42, kind: 'dynamic-vector', name: 'Star' });

    expect(layerById(id)).toMatchObject({ assetId: 42 });
    expect(layerById(id)?.artworkAssetId).toBeUndefined();
  });

  it('inserts an empty dynamic vector without a library', async () => {
    const id = await insert({ kind: 'dynamic-vector', name: 'Dynamic vector' });

    expect(layerById(id)?.config).toEqual({
      dynamic: true,
      name: 'Dynamic vector',
      allowUpload: true,
    });
    expect(inspectVectorSource).not.toHaveBeenCalled();
  });

  it('returns null and leaves the board untouched when the source is not renderable', async () => {
    inspectVectorSource.mockResolvedValue(null);

    expect(await insert({ src: SRC, kind: 'dynamic-vector', name: 'Star' })).toBeNull();
    expect(useArtworkEditorStore.getState().layoutItems[0]?.layers).toHaveLength(0);
  });
});
