import { describe, expect, it, vi } from 'vitest';
import type { ThumbnailValue } from '@/components/library/ChangeThumbnailModal';
import { cropFromRecord, thumbnailFields } from '@/utils/thumbnailFields.util';

const cut = new File(['cut'], 'cut.png', { type: 'image/png' });

const value = (patch: Partial<ThumbnailValue> = {}): ThumbnailValue => ({
  file: cut,
  mode: 'image',
  offset: { x: 121, y: -60.5 },
  zoom: 2,
  ...patch,
});

const uploader = () => {
  let next = 500;
  return vi.fn(async () => ++next);
};

describe('thumbnailFields', () => {
  it('reuses a source that already has media and keeps the crop as shares of the frame', async () => {
    const upload = uploader();

    expect(await thumbnailFields(value({ sourceMediaId: 77 }), upload)).toEqual({
      thumbnailMediaId: 501,
      thumbnailSourceMediaId: 77,
      thumbnailCrop: { zoom: 2, x: 0.5, y: -0.25 },
    });
    expect(upload).toHaveBeenCalledTimes(1);
    expect(upload).toHaveBeenCalledWith(cut, 'thumbnail');
  });

  it('uploads a picked file as the uncropped original', async () => {
    const upload = uploader();
    const picked = new File(['picked'], 'picked.png', { type: 'image/png' });

    const fields = await thumbnailFields(value({ sourceFile: picked }), upload);

    expect(upload).toHaveBeenNthCalledWith(2, picked, 'original');
    expect(fields.thumbnailSourceMediaId).toBe(502);
  });

  it('clears the source and crop for a colour thumbnail', async () => {
    const upload = uploader();

    expect(await thumbnailFields(value({ mode: 'color', sourceMediaId: 77 }), upload)).toEqual({
      thumbnailMediaId: 501,
      thumbnailSourceMediaId: null,
      thumbnailCrop: null,
    });
  });

  it('clears the crop rather than keep one for another picture when the source cannot be read', async () => {
    const upload = uploader();
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));

    const fields = await thumbnailFields(value({ imageUrl: 'https://cdn/a.png' }), upload);

    expect(fields).toEqual({
      thumbnailMediaId: 501,
      thumbnailSourceMediaId: null,
      thumbnailCrop: null,
    });
    vi.unstubAllGlobals();
  });
});

describe('cropFromRecord', () => {
  it('reopens on the saved source at the saved crop', () => {
    expect(
      cropFromRecord({
        thumbnailSourceMedia: {
          id: 9,
          fileUrl: 'https://cdn/source.png',
          fileName: 'source.png',
          mimeType: 'image/png',
          fileSize: 1,
        },
        thumbnailCrop: { zoom: 1.5, x: 0.1, y: 0 },
      }),
    ).toEqual({ sourceUrl: 'https://cdn/source.png', sourceMediaId: 9, zoom: 1.5, x: 0.1, y: 0 });
  });

  it('has nothing to reopen without both the source and the crop', () => {
    expect(cropFromRecord({ thumbnailCrop: { zoom: 1, x: 0, y: 0 } })).toBeUndefined();
    expect(cropFromRecord(undefined)).toBeUndefined();
  });
});
