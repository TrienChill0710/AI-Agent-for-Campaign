import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/api/client.gen', () => ({
  client: { get: vi.fn(), post: vi.fn(), put: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}));

import { client } from '@/lib/api/client.gen';
import {
  createColors,
  deleteColor,
  fetchColor,
  fetchColors,
  reorderColor,
  searchColors,
  updateColor,
} from '@/lib/services/color.service';

const mocked = client as unknown as {
  get: ReturnType<typeof vi.fn>;
  post: ReturnType<typeof vi.fn>;
  put: ReturnType<typeof vi.fn>;
  patch: ReturnType<typeof vi.fn>;
  delete: ReturnType<typeof vi.fn>;
};

const color = {
  id: 90,
  name: 'Sunset Orange',
  collectionId: 7,
  fillType: 'solid' as const,
  solidHex: '#FF5733',
  solidOpacity: 100,
  gradientType: null,
  gradientAngle: null,
  gradientStops: null,
  numericalOrder: 1000,
  thumbnailMedia: null,
  createdAt: '',
  updatedAt: '',
};

const apiError = { statusCode: 404, message: 'Color not found' };
const ok = (data: unknown) => ({ data: { data, message: 'OK', timestamp: '' } });

beforeEach(() => vi.clearAllMocks());

describe('fetchColors', () => {
  const pagination = { limit: 20, currentPage: 1, totalRecords: 1, totalPages: 1 };

  it('reads one page of colors under the library and collection', async () => {
    mocked.get.mockResolvedValue(ok({ data: [color], pagination, timestamp: '' }));

    await expect(
      fetchColors({ libraryId: '3', collectionId: '7', page: 2, limit: 20 }),
    ).resolves.toEqual({ items: [color], pagination });
    expect(mocked.get).toHaveBeenCalledWith({
      url: '/api/libraries/{libraryId}/collections/{collectionId}/colors/list',
      path: { libraryId: 3, collectionId: 7 },
      query: { page: 2, limit: 20 },
    });
  });

  it('sends the sort only when given', async () => {
    mocked.get.mockResolvedValue(ok({ data: [], pagination, timestamp: '' }));

    await fetchColors({ libraryId: 3, collectionId: 7, orderBy: 'name', orderDirection: 'ASC' });
    expect(mocked.get).toHaveBeenCalledWith(
      expect.objectContaining({
        query: { page: 1, limit: 10, orderBy: 'name', orderDirection: 'ASC' },
      }),
    );
  });

  it('throws the API error', async () => {
    mocked.get.mockResolvedValue({ error: apiError });

    await expect(fetchColors({ libraryId: 3, collectionId: 7 })).rejects.toEqual(apiError);
  });
});

describe('createColors', () => {
  it('posts every color in one body', async () => {
    mocked.post.mockResolvedValue(ok([color]));
    const colors = [
      { name: 'Sunset Orange', fillType: 'solid' as const, solidHex: '#FF5733', solidOpacity: 100 },
      {
        name: 'Sunset',
        fillType: 'gradient' as const,
        gradientType: 'linear' as const,
        gradientAngle: 90,
        gradientStops: [
          { position: 0, hex: '#FF0000', opacity: 100 },
          { position: 100, hex: '#0000FF', opacity: 100 },
        ],
        thumbnailMediaId: 401,
      },
    ];

    await expect(createColors('3', '7', colors)).resolves.toEqual([color]);
    expect(mocked.post).toHaveBeenCalledWith({
      url: '/api/libraries/{libraryId}/collections/{collectionId}/colors/create',
      path: { libraryId: 3, collectionId: 7 },
      body: { colors },
    });
  });

  it('throws the API error', async () => {
    mocked.post.mockResolvedValue({ error: apiError });

    await expect(createColors(3, 7, [{ name: 'a', fillType: 'solid' }])).rejects.toEqual(apiError);
  });
});

describe('searchColors', () => {
  it('reads the matches by text', async () => {
    mocked.get.mockResolvedValue(ok({ colors: [color] }));

    await expect(searchColors('3', '7', 'ora')).resolves.toEqual([color]);
    expect(mocked.get).toHaveBeenCalledWith({
      url: '/api/libraries/{libraryId}/collections/{collectionId}/colors/search',
      path: { libraryId: 3, collectionId: 7 },
      query: { text: 'ora' },
    });
  });

  it('throws the API error', async () => {
    mocked.get.mockResolvedValue({ error: apiError });

    await expect(searchColors(3, 7, 'ora')).rejects.toEqual(apiError);
  });
});

describe('fetchColor', () => {
  it('reads one color', async () => {
    mocked.get.mockResolvedValue(ok(color));

    await expect(fetchColor('3', 7, '90')).resolves.toEqual(color);
    expect(mocked.get).toHaveBeenCalledWith({
      url: '/api/libraries/{libraryId}/collections/{collectionId}/colors/{id}',
      path: { libraryId: 3, collectionId: 7, id: 90 },
    });
  });

  it('throws the API error', async () => {
    mocked.get.mockResolvedValue({ error: apiError });

    await expect(fetchColor(3, 7, 999)).rejects.toEqual(apiError);
  });
});

describe('updateColor', () => {
  it('puts the changed fields', async () => {
    mocked.put.mockResolvedValue(ok(color));
    const body = { name: 'Sunset Orange', solidHex: '#FF5733', thumbnailMediaId: null };

    await expect(updateColor('3', 7, '90', body)).resolves.toEqual(color);
    expect(mocked.put).toHaveBeenCalledWith({
      url: '/api/libraries/{libraryId}/collections/{collectionId}/colors/update/{id}',
      path: { libraryId: 3, collectionId: 7, id: 90 },
      body,
    });
  });

  it('throws the API error', async () => {
    mocked.put.mockResolvedValue({ error: apiError });

    await expect(updateColor(3, 7, 90, { name: 'x' })).rejects.toEqual(apiError);
  });
});

describe('deleteColor', () => {
  it('deletes the color and reads the empty body as text', async () => {
    mocked.delete.mockResolvedValue({ data: '' });

    await expect(deleteColor('3', '7', '90')).resolves.toBeUndefined();
    expect(mocked.delete).toHaveBeenCalledWith({
      url: '/api/libraries/{libraryId}/collections/{collectionId}/colors/delete/{id}',
      path: { libraryId: 3, collectionId: 7, id: 90 },
      parseAs: 'text',
    });
  });

  it('throws the API error', async () => {
    mocked.delete.mockResolvedValue({ error: apiError });

    await expect(deleteColor(3, 7, 999)).rejects.toEqual(apiError);
  });
});

describe('reorderColor', () => {
  it('patches the neighbour payload', async () => {
    mocked.patch.mockResolvedValue(ok(color));
    const body = { colorId: 90, prevId: 1, prevOrder: 10, nextId: 2, nextOrder: 20 };

    await expect(reorderColor('3', '7', body)).resolves.toEqual(color);
    expect(mocked.patch).toHaveBeenCalledWith({
      url: '/api/libraries/{libraryId}/collections/{collectionId}/colors/reorder',
      path: { libraryId: 3, collectionId: 7 },
      body,
    });
  });

  it('throws the API error', async () => {
    mocked.patch.mockResolvedValue({ error: apiError });

    await expect(reorderColor(3, 7, { colorId: 999 })).rejects.toEqual(apiError);
  });
});
