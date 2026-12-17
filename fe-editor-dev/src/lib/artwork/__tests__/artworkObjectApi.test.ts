import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ArtworkPersistedLayer } from '@makeit-pod/core/artwork/model/layout';

const { uploadFile, createObject, placeObject } = vi.hoisted(() => ({
  uploadFile: vi.fn(),
  createObject: vi.fn(),
  placeObject: vi.fn(),
}));

vi.mock('@/lib/services/upload.service', () => ({ uploadFile }));

vi.mock('@/lib/api/sdk.gen', () => ({
  ArtworkObject: {
    artworkObjectControllerCreate: createObject,
    artworkObjectControllerPlace: placeObject,
  },
}));

import {
  createArtworkObjectRemote,
  placeArtworkObjectRemote,
  uploadArtworkObjectThumbnail,
} from '@/lib/artwork/artworkObjectApi';

// 1x1 transparent PNG.
const PNG_DATA_URL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';

const imageLayer = {
  id: 'layer-1',
  serverId: 99,
  type: 'IMAGE',
  mode: 'image',
  src: 'https://cdn.example.com/a.png',
  xCoordinate: 10.4,
  yCoordinate: 20.6,
  zCoordinate: 1,
  width: 100,
  height: 50,
  rotation: 0,
  opacity: 1,
  transform: { flipX: false, flipY: false },
} as unknown as ArtworkPersistedLayer;

const THUMBNAIL_KEY = 'media/1/image/thumb.webp';

const uploadedThumbnail = {
  mediaId: 1,
  key: THUMBNAIL_KEY,
  fileUrl: `https://cdn.example.com/${THUMBNAIL_KEY}`,
  fileName: 'object-thumbnail.webp',
};

const createdDto = {
  id: 7,
  shopId: 1,
  type: 'OBJECT',
  name: 'Logo',
  thumbnail: 'https://cdn.example.com/thumb.webp',
  objectType: 'IMAGE',
  layerCount: 1,
  createdAt: '2026-10-11T00:00:00.000Z',
  updatedAt: '2026-10-11T00:00:00.000Z',
  layers: [],
};

beforeEach(() => {
  uploadFile.mockReset();
  createObject.mockReset();
  uploadFile.mockResolvedValue(uploadedThumbnail);
  createObject.mockResolvedValue({ data: { data: createdDto } });
});

describe('uploadArtworkObjectThumbnail', () => {
  it('uploads the data URL as an image thumbnail and returns its key', async () => {
    const key = await uploadArtworkObjectThumbnail(PNG_DATA_URL);

    expect(key).toBe(THUMBNAIL_KEY);
    const [kind, file, options] = uploadFile.mock.calls[0];
    expect(kind).toBe('image');
    expect(options).toEqual({ variant: 'thumbnail' });
    expect(file).toBeInstanceOf(File);
    expect(file.name).toBe('object-thumbnail.png');
    expect(file.type).toBe('image/png');
  });

  it('throws when the upload returns no key', async () => {
    uploadFile.mockResolvedValue({ ...uploadedThumbnail, key: '' });
    await expect(uploadArtworkObjectThumbnail(PNG_DATA_URL)).rejects.toThrow();
  });

  it('rejects a thumbnail over the 10MB upload limit without uploading it', async () => {
    const oversized = { size: 10 * 1024 * 1024 + 1, type: 'image/webp' } as Blob;
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue({ blob: async () => oversized } as Response);
    try {
      await expect(uploadArtworkObjectThumbnail(PNG_DATA_URL)).rejects.toThrow(/too large/);
      expect(uploadFile).not.toHaveBeenCalled();
    } finally {
      fetchSpy.mockRestore();
    }
  });
});

describe('createArtworkObjectRemote', () => {
  it('uploads the thumbnail first, then creates the object with its key', async () => {
    const result = await createArtworkObjectRemote({
      name: 'Logo',
      artworkId: 12,
      layers: [imageLayer],
      thumbnailDataUrl: PNG_DATA_URL,
    });

    expect(result).toEqual(createdDto);
    expect(uploadFile.mock.invocationCallOrder[0]).toBeLessThan(
      createObject.mock.invocationCallOrder[0],
    );
    const { body, throwOnError } = createObject.mock.calls[0][0];
    expect(throwOnError).toBe(true);
    expect(body.name).toBe('Logo');
    expect(body.artworkId).toBe(12);
    expect(body.thumbnail).toBe(THUMBNAIL_KEY);
    expect(body.layerIds).toBeUndefined();
    expect(body.layers).toHaveLength(1);
  });

  it('serializes layers like a layout save, without server ids', async () => {
    await createArtworkObjectRemote({ name: 'Logo', artworkId: 12, layers: [imageLayer] });

    const [layer] = createObject.mock.calls[0][0].body.layers;
    expect(layer.type).toBe('IMAGE');
    expect(layer.xCoordinate).toBe(10);
    expect(layer.yCoordinate).toBe(21);
    expect(layer.id).toBeUndefined();
  });

  it('skips the upload when no thumbnail was captured', async () => {
    await createArtworkObjectRemote({ name: 'Logo', artworkId: 12, layers: [imageLayer] });

    expect(uploadFile).not.toHaveBeenCalled();
    expect(createObject.mock.calls[0][0].body.thumbnail).toBeUndefined();
  });

  it('does not create the object when the thumbnail upload fails', async () => {
    uploadFile.mockRejectedValue(new Error('network'));

    await expect(
      createArtworkObjectRemote({
        name: 'Logo',
        artworkId: 12,
        layers: [imageLayer],
        thumbnailDataUrl: PNG_DATA_URL,
      }),
    ).rejects.toThrow('network');
    expect(createObject).not.toHaveBeenCalled();
  });
});

describe('placeArtworkObjectRemote', () => {
  function layerDto(
    id: number,
    type: 'IMAGE' | 'TEXT',
    x: number,
    y: number,
    width: number,
    height: number,
  ) {
    return {
      id,
      name: `Layer ${id}`,
      ownerType: 'LAYOUT',
      ownerId: 5,
      type,
      xCoordinate: x,
      yCoordinate: y,
      zCoordinate: 1,
      width,
      height,
      rotation: 0,
      opacity: 1,
      hidden: false,
      locked: false,
      objectId: 7,
      objectInstanceId: 'inst-1',
      config: type === 'TEXT' ? { text: 'Hi' } : { src: `https://cdn.example.com/${id}.png` },
      createdAt: '2026-10-11T00:00:00.000Z',
      updatedAt: '2026-10-11T00:00:00.000Z',
    };
  }

  function mockPlacedLayers(layers: ReturnType<typeof layerDto>[]) {
    placeObject.mockResolvedValue({
      data: { data: { objectId: 7, layoutId: 5, objectInstanceId: 'inst-1', layers } },
    });
  }

  it('asks for the layers without persisting and normalizes them to the object origin', async () => {
    mockPlacedLayers([layerDto(1, 'IMAGE', 20, 30, 100, 40), layerDto(2, 'IMAGE', 60, 50, 80, 60)]);

    const result = await placeArtworkObjectRemote({ objectId: 7, artworkId: 12, layoutId: 5 });

    expect(placeObject.mock.calls[0][0]).toMatchObject({
      path: { id: 7 },
      body: { artworkId: 12, layoutId: 5, offsetX: 0, offsetY: 0, persist: false },
    });
    expect(result.width).toBe(120);
    expect(result.height).toBe(80);
    expect(result.layers.map((layer) => [layer.xCoordinate, layer.yCoordinate])).toEqual([
      [0, 0],
      [40, 20],
    ]);
  });

  it('frames text layers with the same selection padding the create flow used', async () => {
    mockPlacedLayers([layerDto(1, 'TEXT', 20, 30, 100, 40)]);

    const result = await placeArtworkObjectRemote({ objectId: 7, artworkId: 12, layoutId: 5 });

    // Text frames are padded (`padSelectionFrame`), so the frame is larger than the
    // raw layer and the layer sits inside it rather than at the origin.
    const [text] = result.layers;
    expect(result.width).toBeGreaterThan(100);
    expect(result.height).toBeGreaterThan(40);
    expect(text.xCoordinate).toBeGreaterThan(0);
    expect(text.xCoordinate + text.width).toBeLessThanOrEqual(result.width);
  });

  it('returns no layers when the object has none the editor can render', async () => {
    placeObject.mockResolvedValue({
      data: { data: { objectId: 7, layoutId: 5, objectInstanceId: 'x', layers: [] } },
    });

    const result = await placeArtworkObjectRemote({ objectId: 7, artworkId: 12, layoutId: 5 });
    expect(result.layers).toEqual([]);
  });
});
