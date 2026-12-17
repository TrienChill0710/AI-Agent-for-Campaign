import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/api/client.gen', () => ({
  client: { get: vi.fn(), post: vi.fn(), put: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}));

import { client } from '@/lib/api/client.gen';
import {
  createVectors,
  deleteVector,
  fetchVector,
  fetchVectors,
  reorderVector,
  searchVectors,
  updateVector,
} from '@/lib/services/vector.service';

const mocked = client as unknown as {
  get: ReturnType<typeof vi.fn>;
  post: ReturnType<typeof vi.fn>;
  put: ReturnType<typeof vi.fn>;
  patch: ReturnType<typeof vi.fn>;
  delete: ReturnType<typeof vi.fn>;
};

const vector = {
  id: 90,
  name: 'arrow',
  collectionId: 7,
  contentHash: 'hash',
  format: 'svg',
  colorType: 'single_color' as const,
  metadata: null,
  numericalOrder: 1000,
  media: {
    id: 11,
    fileUrl: 'https://cdn/arrow.svg',
    fileName: 'arrow.svg',
    mimeType: 'image/svg+xml',
    fileSize: 1,
  },
  thumbnailMedia: null,
  createdAt: '',
  updatedAt: '',
};

const apiError = { statusCode: 404, message: 'Vector not found' };
const ok = (data: unknown) => ({ data: { data, message: 'OK', timestamp: '' } });

beforeEach(() => vi.clearAllMocks());

describe('fetchVectors', () => {
  const pagination = { limit: 20, currentPage: 1, totalRecords: 1, totalPages: 1 };

  it('reads one page of vectors under the library and collection', async () => {
    mocked.get.mockResolvedValue(ok({ data: [vector], pagination, timestamp: '' }));

    await expect(
      fetchVectors({ libraryId: '3', collectionId: '7', page: 2, limit: 20 }),
    ).resolves.toEqual({ items: [vector], pagination });
    expect(mocked.get).toHaveBeenCalledWith({
      url: '/api/libraries/{libraryId}/collections/{collectionId}/vectors/list',
      path: { libraryId: 3, collectionId: 7 },
      query: { page: 2, limit: 20 },
    });
  });

  it('sends the sort only when given', async () => {
    mocked.get.mockResolvedValue(ok({ data: [], pagination, timestamp: '' }));

    await fetchVectors({ libraryId: 3, collectionId: 7, orderBy: 'name', orderDirection: 'ASC' });
    expect(mocked.get).toHaveBeenCalledWith(
      expect.objectContaining({
        query: { page: 1, limit: 10, orderBy: 'name', orderDirection: 'ASC' },
      }),
    );
  });

  it('throws the API error', async () => {
    mocked.get.mockResolvedValue({ error: apiError });

    await expect(fetchVectors({ libraryId: 3, collectionId: 7 })).rejects.toEqual(apiError);
  });
});

describe('createVectors', () => {
  it('posts every vector in one body', async () => {
    mocked.post.mockResolvedValue(ok([vector]));
    const vectors = [{ name: 'arrow', mediaId: 11, colorType: 'single_color' as const }];

    await expect(createVectors('3', '7', vectors)).resolves.toEqual([vector]);
    expect(mocked.post).toHaveBeenCalledWith({
      url: '/api/libraries/{libraryId}/collections/{collectionId}/vectors/create',
      path: { libraryId: 3, collectionId: 7 },
      body: { vectors },
    });
  });

  it('throws the API error', async () => {
    mocked.post.mockResolvedValue({ error: apiError });

    await expect(createVectors(3, 7, [{ name: 'a', mediaId: 1 }])).rejects.toEqual(apiError);
  });
});

describe('searchVectors', () => {
  it('reads the matches by text', async () => {
    mocked.get.mockResolvedValue(ok({ vectors: [vector] }));

    await expect(searchVectors('3', '7', 'arr')).resolves.toEqual([vector]);
    expect(mocked.get).toHaveBeenCalledWith({
      url: '/api/libraries/{libraryId}/collections/{collectionId}/vectors/search',
      path: { libraryId: 3, collectionId: 7 },
      query: { text: 'arr' },
    });
  });

  it('throws the API error', async () => {
    mocked.get.mockResolvedValue({ error: apiError });

    await expect(searchVectors(3, 7, 'arr')).rejects.toEqual(apiError);
  });
});

describe('fetchVector', () => {
  it('reads one vector', async () => {
    mocked.get.mockResolvedValue(ok(vector));

    await expect(fetchVector('3', 7, '90')).resolves.toEqual(vector);
    expect(mocked.get).toHaveBeenCalledWith({
      url: '/api/libraries/{libraryId}/collections/{collectionId}/vectors/{id}',
      path: { libraryId: 3, collectionId: 7, id: 90 },
    });
  });

  it('throws the API error', async () => {
    mocked.get.mockResolvedValue({ error: apiError });

    await expect(fetchVector(3, 7, 999)).rejects.toEqual(apiError);
  });
});

describe('updateVector', () => {
  it('puts the changed fields', async () => {
    mocked.put.mockResolvedValue(ok(vector));
    const body = { name: 'arrow', colorType: 'multi_color' as const, thumbnailMediaId: null };

    await expect(updateVector('3', 7, '90', body)).resolves.toEqual(vector);
    expect(mocked.put).toHaveBeenCalledWith({
      url: '/api/libraries/{libraryId}/collections/{collectionId}/vectors/update/{id}',
      path: { libraryId: 3, collectionId: 7, id: 90 },
      body,
    });
  });

  it('throws the API error', async () => {
    mocked.put.mockResolvedValue({ error: apiError });

    await expect(updateVector(3, 7, 90, { name: 'x' })).rejects.toEqual(apiError);
  });
});

describe('deleteVector', () => {
  it('deletes the vector and reads the empty body as text', async () => {
    mocked.delete.mockResolvedValue({ data: '' });

    await expect(deleteVector('3', '7', '90')).resolves.toBeUndefined();
    expect(mocked.delete).toHaveBeenCalledWith({
      url: '/api/libraries/{libraryId}/collections/{collectionId}/vectors/delete/{id}',
      path: { libraryId: 3, collectionId: 7, id: 90 },
      parseAs: 'text',
    });
  });

  it('throws the API error', async () => {
    mocked.delete.mockResolvedValue({ error: apiError });

    await expect(deleteVector(3, 7, 999)).rejects.toEqual(apiError);
  });
});

describe('reorderVector', () => {
  it('patches the neighbour payload', async () => {
    mocked.patch.mockResolvedValue(ok(vector));
    const body = { vectorId: 90, prevId: 1, prevOrder: 10, nextId: 2, nextOrder: 20 };

    await expect(reorderVector('3', '7', body)).resolves.toEqual(vector);
    expect(mocked.patch).toHaveBeenCalledWith({
      url: '/api/libraries/{libraryId}/collections/{collectionId}/vectors/reorder',
      path: { libraryId: 3, collectionId: 7 },
      body,
    });
  });

  it('throws the API error', async () => {
    mocked.patch.mockResolvedValue({ error: apiError });

    await expect(reorderVector(3, 7, { vectorId: 999 })).rejects.toEqual(apiError);
  });
});
