import { describe, expect, it, vi } from 'vitest';
import { withPreviewSource } from '@/lib/artwork/previewSource';
import { createDefaultArtworkImageLayer } from '@makeit-pod/core/artwork/layers/image/defaults';
import { createDefaultArtworkVectorLayer } from '@makeit-pod/core/artwork/layers/vector/defaults';

vi.mock('@/lib/artwork/imageSource', () => ({ inspectImageSource: vi.fn() }));
vi.mock('@/lib/artwork/vectorSource', () => ({ inspectVectorSource: vi.fn() }));

const image = {
  ...createDefaultArtworkImageLayer({ x: 0, y: 0, zCoordinate: 0, src: 'media/a.png' }),
  naturalWidth: 640,
  naturalHeight: 480,
};
const vector = {
  ...createDefaultArtworkVectorLayer({
    x: 0,
    y: 0,
    zCoordinate: 0,
    src: 'media/a.svg',
    naturalWidth: 300,
    naturalHeight: 100,
  }),
  width: 400,
  height: 250,
};

describe('withPreviewSource', () => {
  it("draws the buyer's file at its own size, not the layer file's", () => {
    expect(withPreviewSource(image, 'blob:photo', { width: 300, height: 500 })).toMatchObject({
      src: 'blob:photo',
      naturalWidth: 300,
      naturalHeight: 500,
    });
  });

  it('leaves an image without a size when the file could not be measured', () => {
    const preview = withPreviewSource(image, 'blob:photo', null);

    expect(preview.src).toBe('blob:photo');
    expect(preview).not.toHaveProperty('naturalWidth');
    expect(preview).not.toHaveProperty('naturalHeight');
  });

  it('gives a vector without a size its box, never the previous file size', () => {
    expect(withPreviewSource(vector, 'blob:logo', null)).toMatchObject({
      src: 'blob:logo',
      naturalWidth: 400,
      naturalHeight: 250,
    });
    expect(withPreviewSource(vector, 'blob:logo', { width: 50, height: 50 })).toMatchObject({
      naturalWidth: 50,
      naturalHeight: 50,
    });
  });

  it('drops the stored file ids, which the baker would draw ahead of the new src', () => {
    for (const layer of [image, vector]) {
      const stored = { ...layer, assetId: 11, artworkAssetId: 12 };
      const preview = withPreviewSource(stored, 'blob:pick', null);

      expect(preview.src).toBe('blob:pick');
      expect(preview).not.toHaveProperty('assetId');
      expect(preview).not.toHaveProperty('artworkAssetId');
    }
  });
});
