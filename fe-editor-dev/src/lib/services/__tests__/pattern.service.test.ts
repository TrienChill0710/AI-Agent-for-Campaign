import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/api/client.gen', () => ({
  client: { get: vi.fn(), post: vi.fn(), put: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}));

import { client } from '@/lib/api/client.gen';
import {
  createPatterns,
  deletePattern,
  fetchPattern,
  fetchPatterns,
  reorderPattern,
  searchPatterns,
  updatePattern,
} from '@/lib/services/pattern.service';

const mocked = client as unknown as {
  get: ReturnType<typeof vi.fn>;
  post: ReturnType<typeof vi.fn>;
  put: ReturnType<typeof vi.fn>;
  patch: ReturnType<typeof vi.fn>;
  delete: ReturnType<typeof vi.fn>;
};

const pattern = {
  id: 90,
  name: 'Floral Texture',
  collectionId: 7,
  contentHash: 'hash',
  format: 'png',
  width: 512,
  height: 512,
  hasAlpha: true,
  numericalOrder: 1000,
  media: {
    id: 11,
    fileUrl: 'https://cdn/floral.png',
    fileName: 'floral.png',
    mimeType: 'image/png',
    fileSize: 1,
  },
  thumbnailMedia: null,
  createdAt: '',
  updatedAt: '',
};

const apiError = { statusCode: 404, message: 'Pattern not found' };
const ok = (data: unknown) => ({ data: { data, message: 'OK', timestamp: '' } });

beforeEach(() => vi.clearAllMocks());

describe('fetchPatterns', () => {
  const pagination = { limit: 20, currentPage: 1, totalRecords: 1, totalPages: 1 };

  it('reads one page of patterns under the library and collection', async () => {
    mocked.get.mockResolvedValue(ok({ data: [pattern], pagination, timestamp: '' }));

    await expect(
      fetchPatterns({ libraryId: '3', collectionId: '7', page: 2, limit: 20 }),
    ).resolves.toEqual({ items: [pattern], pagination });
    expect(mocked.get).toHaveBeenCalledWith({
      url: '/api/libraries/{libraryId}/collections/{collectionId}/patterns/list',
      path: { libraryId: 3, collectionId: 7 },
      query: { page: 2, limit: 20 },
    });
  });

  it('sends the sort only when given', async () => {
    mocked.get.mockResolvedValue(ok({ data: [], pagination, timestamp: '' }));

    await fetchPatterns({ libraryId: 3, collectionId: 7, orderBy: 'name', orderDirection: 'ASC' });
    expect(mocked.get).toHaveBeenCalledWith(
      expect.objectContaining({
        query: { page: 1, limit: 10, orderBy: 'name', orderDirection: 'ASC' },
      }),
    );
  });

  it('throws the API error', async () => {
    mocked.get.mockResolvedValue({ error: apiError });

    await expect(fetchPatterns({ libraryId: 3, collectionId: 7 })).rejects.toEqual(apiError);
  });
});

describe('createPatterns', () => {
  it('posts every pattern in one body', async () => {
    mocked.post.mockResolvedValue(ok([pattern]));
    const patterns = [
      {
        name: 'Floral Texture',
        mediaId: 11,
        thumbnailMediaId: 12,
        contentHash: 'hash',
        width: 512,
        height: 512,
        hasAlpha: true,
      },
    ];

    await expect(createPatterns('3', '7', patterns)).resolves.toEqual([pattern]);
    expect(mocked.post).toHaveBeenCalledWith({
      url: '/api/libraries/{libraryId}/collections/{collectionId}/patterns/create',
      path: { libraryId: 3, collectionId: 7 },
      body: { patterns },
    });
  });

  it('throws the API error', async () => {
    mocked.post.mockResolvedValue({ error: apiError });

    await expect(createPatterns(3, 7, [{ name: 'a', mediaId: 1 }])).rejects.toEqual(apiError);
  });
});

describe('searchPatterns', () => {
  it('reads the matches by text', async () => {
    mocked.get.mockResolvedValue(ok({ patterns: [pattern] }));

    await expect(searchPatterns('3', '7', 'flo')).resolves.toEqual([pattern]);
    expect(mocked.get).toHaveBeenCalledWith({
      url: '/api/libraries/{libraryId}/collections/{collectionId}/patterns/search',
      path: { libraryId: 3, collectionId: 7 },
      query: { text: 'flo' },
    });
  });

  it('throws the API error', async () => {
    mocked.get.mockResolvedValue({ error: apiError });

    await expect(searchPatterns(3, 7, 'flo')).rejects.toEqual(apiError);
  });
});

describe('fetchPattern', () => {
  it('reads one pattern', async () => {
    mocked.get.mockResolvedValue(ok(pattern));

    await expect(fetchPattern('3', 7, '90')).resolves.toEqual(pattern);
    expect(mocked.get).toHaveBeenCalledWith({
      url: '/api/libraries/{libraryId}/collections/{collectionId}/patterns/{id}',
      path: { libraryId: 3, collectionId: 7, id: 90 },
    });
  });

  it('throws the API error', async () => {
    mocked.get.mockResolvedValue({ error: apiError });

    await expect(fetchPattern(3, 7, 999)).rejects.toEqual(apiError);
  });
});

describe('updatePattern', () => {
  it('puts the changed fields', async () => {
    mocked.put.mockResolvedValue(ok(pattern));
    const body = { name: 'Floral Texture', thumbnailMediaId: null };

    await expect(updatePattern('3', 7, '90', body)).resolves.toEqual(pattern);
    expect(mocked.put).toHaveBeenCalledWith({
      url: '/api/libraries/{libraryId}/collections/{collectionId}/patterns/update/{id}',
      path: { libraryId: 3, collectionId: 7, id: 90 },
      body,
    });
  });

  it('throws the API error', async () => {
    mocked.put.mockResolvedValue({ error: apiError });

    await expect(updatePattern(3, 7, 90, { name: 'x' })).rejects.toEqual(apiError);
  });
});

describe('deletePattern', () => {
  it('deletes the pattern and reads the empty body as text', async () => {
    mocked.delete.mockResolvedValue({ data: '' });

    await expect(deletePattern('3', '7', '90')).resolves.toBeUndefined();
    expect(mocked.delete).toHaveBeenCalledWith({
      url: '/api/libraries/{libraryId}/collections/{collectionId}/patterns/delete/{id}',
      path: { libraryId: 3, collectionId: 7, id: 90 },
      parseAs: 'text',
    });
  });

  it('throws the API error', async () => {
    mocked.delete.mockResolvedValue({ error: apiError });

    await expect(deletePattern(3, 7, 999)).rejects.toEqual(apiError);
  });
});

describe('reorderPattern', () => {
  it('patches the neighbour payload', async () => {
    mocked.patch.mockResolvedValue(ok(pattern));
    const body = { patternId: 90, prevId: 1, prevOrder: 10, nextId: 2, nextOrder: 20 };

    await expect(reorderPattern('3', '7', body)).resolves.toEqual(pattern);
    expect(mocked.patch).toHaveBeenCalledWith({
      url: '/api/libraries/{libraryId}/collections/{collectionId}/patterns/reorder',
      path: { libraryId: 3, collectionId: 7 },
      body,
    });
  });

  it('throws the API error', async () => {
    mocked.patch.mockResolvedValue({ error: apiError });

    await expect(reorderPattern(3, 7, { patternId: 999 })).rejects.toEqual(apiError);
  });
});
