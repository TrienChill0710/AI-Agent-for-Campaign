import { beforeEach, describe, expect, it, vi } from 'vitest';
import { insertImageLayer, PLACEHOLDER_CANVAS_SRC } from '@/lib/artwork/imageInsertion';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import type { ArtworkImageLayer } from '@makeit-pod/core/artwork/layers/image/schema';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { DEFAULT_LAYOUT_BACKGROUND } from '@makeit-pod/core/artwork/model/layoutDefaults';

const inspectImageSource = vi.hoisted(() => vi.fn());

vi.mock('@/lib/artwork/imageSource', () => ({ inspectImageSource }));

const SRC = 'https://cdn.test/photo.png';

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

const store = () => useArtworkEditorStore.getState();

const insert = (params: Partial<Parameters<typeof insertImageLayer>[0]>) =>
  insertImageLayer({
    board,
    viewport: { width: 1000, height: 800 },
    camera: { zoom: 1 },
    src: SRC,
    ...params,
  });

const layerById = (id: string | null) =>
  store()
    .layoutItems.find((item) => item.id === board.id)
    ?.layers?.find((layer) => (layer as { id?: string }).id === id) as ArtworkImageLayer;

const centreOf = (layer: ArtworkImageLayer) => ({
  x: layer.xCoordinate + layer.width / 2,
  y: layer.yCoordinate + layer.height / 2,
});

describe('insertImageLayer', () => {
  beforeEach(() => {
    inspectImageSource.mockReset().mockResolvedValue({ width: 400, height: 200 });
    store().hydrate({ layoutItems: [board], activeLayoutId: board.id, selectedLayoutIds: [] });
  });

  it('centres the layer on the drop point', async () => {
    const layer = layerById(await insert({ dropPoint: { x: 120, y: 340 } }));

    expect(centreOf(layer).x).toBeCloseTo(120, 0);
    expect(centreOf(layer).y).toBeCloseTo(340, 0);
  });

  it('keeps the measured size of an image on the layer', async () => {
    const layer = layerById(await insert({}));

    expect(layer.src).toBe(SRC);
    expect(layer.naturalWidth).toBe(400);
    expect(layer.naturalHeight).toBe(200);
    expect(layer.width / layer.height).toBeCloseTo(2, 5);
    expect(layer.config).not.toHaveProperty('name');
  });

  it('does not measure a placeholder and marks it as one', async () => {
    const layer = layerById(
      await insert({ src: PLACEHOLDER_CANVAS_SRC, kind: 'placeholder', name: 'Image placeholder' }),
    );

    expect(inspectImageSource).not.toHaveBeenCalled();
    expect(layer.src).toBe(PLACEHOLDER_CANVAS_SRC);
    expect(layer.naturalWidth).toBeUndefined();
    expect(layer.config).toMatchObject({
      placeholder: true,
      name: 'Image placeholder',
      allowUpload: true,
    });
  });

  it('marks a dynamic image with a source as custom', async () => {
    const withSource = layerById(await insert({ kind: 'dynamic-image' }));
    const empty = layerById(await insert({ src: '', kind: 'dynamic-image' }));

    expect(withSource.config).toMatchObject({ dynamic: true, customDynamicImage: true });
    expect(empty.config).toMatchObject({ dynamic: true });
    expect(empty.config).not.toHaveProperty('name');
    expect(empty.config?.customDynamicImage).toBeUndefined();
    expect(empty.src).toBeUndefined();
  });

  it('offsets a later layer by the number already inserted', async () => {
    const first = layerById(await insert({ kind: 'placeholder', existingCount: 0 }));
    const second = layerById(await insert({ kind: 'placeholder', existingCount: 1 }));

    expect(second.xCoordinate).not.toBe(first.xCoordinate);
    expect(second.width).toBe(first.width);
  });

  it('records one undo step per inserted layer', async () => {
    await insert({ kind: 'placeholder' });

    expect(store().past).toHaveLength(1);
    store().undo();
    expect(store().layoutItems.find((item) => item.id === board.id)?.layers ?? []).toEqual([]);
  });
});
