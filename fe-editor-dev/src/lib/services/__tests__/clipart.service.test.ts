import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/api/client.gen', () => ({
  client: { get: vi.fn(), post: vi.fn(), put: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}));

import { client } from '@/lib/api/client.gen';
import {
  createCliparts,
  deleteClipart,
  fetchClipart,
  fetchCliparts,
  reorderClipart,
  searchCliparts,
  updateClipart,
} from '@/lib/services/clipart.service';
import { clipartsFromUploads } from '@/utils/clipart.util';

const mocked = client as unknown as {
  get: ReturnType<typeof vi.fn>;
  post: ReturnType<typeof vi.fn>;
  put: ReturnType<typeof vi.fn>;
  patch: ReturnType<typeof vi.fn>;
  delete: ReturnType<typeof vi.fn>;
};

const clipart = {
  id: 90,
  name: 'bird.png',
  assetType: 'clipart' as const,
  collectionId: 7,
  media: {
    id: 11,
    fileUrl: 'https://cdn/bird.png',
    fileName: 'bird.png',
    mimeType: 'image/png',
    fileSize: 1,
  },
  thumbnailMedia: null,
  createdAt: '',
  updatedAt: '',
};

beforeEach(() => vi.clearAllMocks());

describe('createCliparts', () => {
  it('posts every clipart in one body under the library and collection', async () => {
    mocked.post.mockResolvedValue({ data: { data: [clipart], message: 'OK', timestamp: '' } });

    await expect(
      createCliparts('3', '7', [{ name: 'bird.png', mediaId: 11, thumbnailMediaId: 12 }]),
    ).resolves.toEqual([clipart]);

    expect(mocked.post).toHaveBeenCalledWith({
      url: '/api/libraries/{libraryId}/collections/{collectionId}/cliparts/create',
      path: { libraryId: 3, collectionId: 7 },
      body: { cliparts: [{ name: 'bird.png', mediaId: 11, thumbnailMediaId: 12 }] },
    });
  });

  it('throws the API error instead of returning undefined', async () => {
    mocked.post.mockResolvedValue({
      error: { statusCode: 422, message: 'mediaId must be a number' },
    });

    await expect(createCliparts(3, 7, [])).rejects.toEqual({
      statusCode: 422,
      message: 'mediaId must be a number',
    });
  });
});

describe('fetchCliparts', () => {
  const pagination = { limit: 20, currentPage: 1, totalRecords: 1, totalPages: 1 };

  it('lists the cliparts of one collection with paging', async () => {
    mocked.get.mockResolvedValue({
      data: { data: { data: [clipart], pagination, timestamp: '' }, message: 'OK', timestamp: '' },
    });

    const result = await fetchCliparts({ libraryId: '3', collectionId: '7', page: 2, limit: 20 });

    expect(mocked.get).toHaveBeenCalledWith({
      url: '/api/libraries/{libraryId}/collections/{collectionId}/cliparts/list',
      path: { libraryId: 3, collectionId: 7 },
      query: { page: 2, limit: 20 },
    });
    expect(result).toEqual({ cliparts: [clipart], pagination });
  });

  it('uses the API defaults and adds ordering only when asked for', async () => {
    mocked.get.mockResolvedValue({
      data: { data: { data: [], pagination, timestamp: '' }, message: 'OK', timestamp: '' },
    });

    await fetchCliparts({ libraryId: 3, collectionId: 7, orderBy: 'name', orderDirection: 'ASC' });

    expect(mocked.get).toHaveBeenCalledWith({
      url: '/api/libraries/{libraryId}/collections/{collectionId}/cliparts/list',
      path: { libraryId: 3, collectionId: 7 },
      query: { page: 1, limit: 10, orderBy: 'name', orderDirection: 'ASC' },
    });
  });

  it('throws the API error', async () => {
    mocked.get.mockResolvedValue({ error: { statusCode: 404, message: 'Collection not found' } });

    await expect(fetchCliparts({ libraryId: 3, collectionId: 99 })).rejects.toEqual({
      statusCode: 404,
      message: 'Collection not found',
    });
  });
});

describe('searchCliparts', () => {
  it('searches inside one collection and unwraps the cliparts group', async () => {
    mocked.get.mockResolvedValue({
      data: { data: { cliparts: [clipart] }, message: 'OK', timestamp: '' },
    });

    await expect(searchCliparts(3, '7', 'bird')).resolves.toEqual([clipart]);
    expect(mocked.get).toHaveBeenCalledWith({
      url: '/api/libraries/{libraryId}/collections/{collectionId}/cliparts/search',
      path: { libraryId: 3, collectionId: 7 },
      query: { text: 'bird' },
    });
  });

  it('throws the API error', async () => {
    mocked.get.mockResolvedValue({
      error: { statusCode: 422, message: 'text should not be empty' },
    });

    await expect(searchCliparts(3, 7, '')).rejects.toEqual({
      statusCode: 422,
      message: 'text should not be empty',
    });
  });
});

describe('fetchClipart', () => {
  it('reads one clipart under its library and collection', async () => {
    mocked.get.mockResolvedValue({ data: { data: clipart, message: 'OK', timestamp: '' } });

    await expect(fetchClipart('3', 7, '90')).resolves.toEqual(clipart);
    expect(mocked.get).toHaveBeenCalledWith({
      url: '/api/libraries/{libraryId}/collections/{collectionId}/cliparts/{id}',
      path: { libraryId: 3, collectionId: 7, id: 90 },
    });
  });

  it('throws the API error', async () => {
    mocked.get.mockResolvedValue({ error: { statusCode: 404, message: 'Clipart not found' } });

    await expect(fetchClipart(3, 7, 999)).rejects.toEqual({
      statusCode: 404,
      message: 'Clipart not found',
    });
  });
});

describe('updateClipart', () => {
  it('puts the new name to the clipart', async () => {
    mocked.put.mockResolvedValue({ data: { data: clipart, message: 'OK', timestamp: '' } });

    await expect(updateClipart('3', 7, '90', { name: 'bird.png' })).resolves.toEqual(clipart);
    expect(mocked.put).toHaveBeenCalledWith({
      url: '/api/libraries/{libraryId}/collections/{collectionId}/cliparts/update/{id}',
      path: { libraryId: 3, collectionId: 7, id: 90 },
      body: { name: 'bird.png' },
    });
  });

  it('throws the API error', async () => {
    mocked.put.mockResolvedValue({ error: { statusCode: 422, message: 'name too long' } });

    await expect(updateClipart(3, 7, 90, { name: 'x' })).rejects.toEqual({
      statusCode: 422,
      message: 'name too long',
    });
  });
});

describe('deleteClipart', () => {
  it('deletes the clipart and reads the empty body as text', async () => {
    mocked.delete.mockResolvedValue({ data: '' });

    await expect(deleteClipart('3', '7', '90')).resolves.toBeUndefined();
    expect(mocked.delete).toHaveBeenCalledWith({
      url: '/api/libraries/{libraryId}/collections/{collectionId}/cliparts/delete/{id}',
      path: { libraryId: 3, collectionId: 7, id: 90 },
      parseAs: 'text',
    });
  });

  it('throws the API error', async () => {
    mocked.delete.mockResolvedValue({ error: { statusCode: 404, message: 'Clipart not found' } });

    await expect(deleteClipart(3, 7, 999)).rejects.toEqual({
      statusCode: 404,
      message: 'Clipart not found',
    });
  });
});

describe('reorderClipart', () => {
  it('patches the neighbour payload under the collection', async () => {
    mocked.patch.mockResolvedValue({ data: { data: clipart, message: 'OK', timestamp: '' } });
    const body = { clipartId: 90, prevId: 1, prevOrder: 10, nextId: 2, nextOrder: 20 };

    await expect(reorderClipart('3', '7', body)).resolves.toEqual(clipart);
    expect(mocked.patch).toHaveBeenCalledWith({
      url: '/api/libraries/{libraryId}/collections/{collectionId}/cliparts/reorder',
      path: { libraryId: 3, collectionId: 7 },
      body,
    });
  });

  it('throws the API error', async () => {
    mocked.patch.mockResolvedValue({ error: { statusCode: 404, message: 'Clipart not found' } });

    await expect(reorderClipart(3, 7, { clipartId: 999 })).rejects.toEqual({
      statusCode: 404,
      message: 'Clipart not found',
    });
  });
});

describe('clipartsFromUploads', () => {
  it('maps each uploaded file to its name and media id', () => {
    expect(
      clipartsFromUploads([
        {
          id: 11,
          key: 'media/1/image/11.png',
          fileName: 'bird.png',
          fileUrl: 'https://cdn/bird.png',
          originalName: 'bird',
        },
        {
          id: 12,
          key: 'media/1/image/12.png',
          fileName: 'fish.png',
          fileUrl: 'https://cdn/fish.png',
          originalName: 'fish',
        },
      ]),
    ).toEqual([
      { name: 'bird', mediaId: 11 },
      { name: 'fish', mediaId: 12 },
    ]);
  });
});
