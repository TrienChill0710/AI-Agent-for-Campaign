import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createDefaultArtworkImageLayer } from '@makeit-pod/core/artwork/layers/image/defaults';
import { createDefaultArtworkVectorLayer } from '@makeit-pod/core/artwork/layers/vector/defaults';
import { fillSourceSizes } from '@/lib/artwork/sourceSizes';
import { layout } from '@/stores/artwork/__tests__/artworkPagesTestFixtures';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';

const mocks = vi.hoisted(() => ({
  imageSize: vi.fn(),
  vectorInfo: vi.fn(),
}));

vi.mock('@/lib/artwork/imageSource', () => ({ inspectImageSource: mocks.imageSize }));
vi.mock('@/lib/artwork/vectorSource', () => ({ inspectVectorSource: mocks.vectorInfo }));

const IMAGE_SRC = 'https://cdn.test/media/photo.png';
const VECTOR_SRC = 'https://cdn.test/media/logo.svg';

const store = () => useArtworkEditorStore.getState();
const layersOf = (page: 'active' | number) =>
  (page === 'active' ? store().layoutItems : store().pageContents[page])?.[0]?.layers ?? [];

beforeEach(() => {
  mocks.imageSize.mockReset();
  mocks.vectorInfo.mockReset();
  store().hydrateDocument({
    pages: [
      {
        id: 1,
        name: 'Page 1',
        sortOrder: 0,
        layoutItems: [
          layout({
            id: 'board-1',
            layers: [
              createDefaultArtworkImageLayer({ x: 0, y: 0, zCoordinate: 0, src: IMAGE_SRC }),
            ],
          }),
        ],
      },
      {
        id: 2,
        name: 'Page 2',
        sortOrder: 1,
        layoutItems: [
          layout({
            id: 'board-2',
            layers: [
              createDefaultArtworkVectorLayer({
                x: 0,
                y: 0,
                zCoordinate: 0,
                src: VECTOR_SRC,
                naturalWidth: 200,
                naturalHeight: 200,
              }),
            ],
          }),
        ],
      },
    ],
  });
});

describe('fillSourceSizes', () => {
  it('measures the files of every page and writes their sizes in', async () => {
    mocks.imageSize.mockResolvedValue({ width: 640, height: 480 });
    mocks.vectorInfo.mockResolvedValue({ size: { width: 300, height: 100 } });

    await fillSourceSizes();

    expect(mocks.imageSize).toHaveBeenCalledWith(IMAGE_SRC);
    expect(mocks.vectorInfo).toHaveBeenCalledWith(VECTOR_SRC);
    expect(layersOf('active')[0]).toMatchObject({ naturalWidth: 640, naturalHeight: 480 });
    expect(layersOf(2)[0]).toMatchObject({ naturalWidth: 300, naturalHeight: 100 });
  });

  it('leaves a layer as it was when its file cannot be read or gives no size', async () => {
    mocks.imageSize.mockResolvedValue(null);
    mocks.vectorInfo.mockResolvedValue({ size: null });

    await fillSourceSizes();

    expect(layersOf('active')[0]).not.toHaveProperty('naturalWidth');
    expect(layersOf(2)[0]).toMatchObject({ naturalWidth: 200, naturalHeight: 200 });
  });
});
