import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/api/client.gen', () => ({
  client: { get: vi.fn(), post: vi.fn(), put: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}));

import { client } from '@/lib/api/client.gen';
import {
  addCollectionTags,
  createCollection,
  deleteCollection,
  duplicateCollection,
  fetchCollection,
  reorderCollection,
  updateCollection,
  fetchCollections,
  searchCollections,
} from '@/lib/services/collection.service';

const mocked = client as unknown as {
  get: ReturnType<typeof vi.fn>;
  post: ReturnType<typeof vi.fn>;
  put: ReturnType<typeof vi.fn>;
  patch: ReturnType<typeof vi.fn>;
  delete: ReturnType<typeof vi.fn>;
};

const collection = {
  id: 7,
  name: 'Summer Collection',
  libraryId: 3,
  itemsCount: 0,
  previewItems: [],
  createdAt: '',
  updatedAt: '',
};

beforeEach(() => vi.clearAllMocks());

describe('createCollection', () => {
  it('posts the name under the library and unwraps the nested collection', async () => {
    mocked.post.mockResolvedValue({
      data: { data: { collection }, message: 'OK', timestamp: '' },
    });

    await expect(createCollection('3', { name: 'Summer Collection' })).resolves.toEqual(collection);
    expect(mocked.post).toHaveBeenCalledWith({
      url: '/api/libraries/{libraryId}/collections/create',
      path: { libraryId: 3 },
      body: { name: 'Summer Collection' },
    });
  });

  it('sends an empty body when no name is given, letting the API name it', async () => {
    mocked.post.mockResolvedValue({
      data: { data: { collection }, message: 'OK', timestamp: '' },
    });

    await createCollection(3);

    expect(mocked.post).toHaveBeenCalledWith({
      url: '/api/libraries/{libraryId}/collections/create',
      path: { libraryId: 3 },
      body: {},
    });
  });

  it('throws the API error', async () => {
    mocked.post.mockResolvedValue({ error: { statusCode: 404, message: 'Library not found' } });

    await expect(createCollection(99)).rejects.toEqual({
      statusCode: 404,
      message: 'Library not found',
    });
  });
});

describe('fetchCollections', () => {
  const pagination = { limit: 20, currentPage: 1, totalRecords: 1, totalPages: 1 };

  it('lists the collections of one library with paging', async () => {
    mocked.get.mockResolvedValue({
      data: {
        data: { data: [collection], pagination, timestamp: '' },
        message: 'OK',
        timestamp: '',
      },
    });

    const result = await fetchCollections({ libraryId: '3', page: 2, limit: 20 });

    expect(mocked.get).toHaveBeenCalledWith({
      url: '/api/libraries/{libraryId}/collections/list',
      path: { libraryId: 3 },
      query: { page: 2, limit: 20 },
    });
    expect(result).toEqual({ collections: [collection], pagination });
  });

  it('adds ordering only when asked for', async () => {
    mocked.get.mockResolvedValue({
      data: { data: { data: [], pagination, timestamp: '' }, message: 'OK', timestamp: '' },
    });

    await fetchCollections({ libraryId: 3, orderBy: 'name', orderDirection: 'ASC' });

    expect(mocked.get).toHaveBeenCalledWith({
      url: '/api/libraries/{libraryId}/collections/list',
      path: { libraryId: 3 },
      query: { page: 1, limit: 10, orderBy: 'name', orderDirection: 'ASC' },
    });
  });

  it('throws the API error', async () => {
    mocked.get.mockResolvedValue({ error: { statusCode: 401, message: 'Unauthorized' } });

    await expect(fetchCollections({ libraryId: 3 })).rejects.toEqual({
      statusCode: 401,
      message: 'Unauthorized',
    });
  });
});

describe('searchCollections', () => {
  it('searches within one library and unwraps both groups', async () => {
    const matches = { collections: [], items: [] };
    mocked.get.mockResolvedValue({ data: { data: matches, message: 'OK', timestamp: '' } });

    await expect(searchCollections(3, 'outline')).resolves.toEqual(matches);
    expect(mocked.get).toHaveBeenCalledWith({
      url: '/api/libraries/{libraryId}/collections/search',
      path: { libraryId: 3 },
      query: { text: 'outline' },
    });
  });

  it('throws the API error', async () => {
    mocked.get.mockResolvedValue({ error: { statusCode: 404, message: 'Library not found' } });

    await expect(searchCollections(9, 'x')).rejects.toEqual({
      statusCode: 404,
      message: 'Library not found',
    });
  });
});

describe('duplicateCollection', () => {
  it('posts to the duplicate path with both ids and no body', async () => {
    const copy = { ...collection, id: 8, name: 'Summer Collection (1)' };
    mocked.post.mockResolvedValue({ data: { data: copy, message: 'OK', timestamp: '' } });

    await expect(duplicateCollection(3, 7)).resolves.toEqual(copy);
    expect(mocked.post).toHaveBeenCalledWith({
      url: '/api/libraries/{libraryId}/collections/duplicate/{id}',
      path: { libraryId: 3, id: 7 },
    });
  });

  it('throws when the collection is gone', async () => {
    mocked.post.mockResolvedValue({ error: { statusCode: 404, message: 'Collection not found' } });

    await expect(duplicateCollection(3, 99)).rejects.toEqual({
      statusCode: 404,
      message: 'Collection not found',
    });
  });
});

describe('fetchCollection', () => {
  it('reads one collection with both ids in the path', async () => {
    const detail = { ...collection, cliparts: [] };
    mocked.get.mockResolvedValue({ data: { data: detail, message: 'OK', timestamp: '' } });

    await expect(fetchCollection('3', '7')).resolves.toEqual(detail);
    expect(mocked.get).toHaveBeenCalledWith({
      url: '/api/libraries/{libraryId}/collections/{id}',
      path: { libraryId: 3, id: 7 },
    });
  });

  it('throws on a missing collection', async () => {
    mocked.get.mockResolvedValue({ error: { statusCode: 404, message: 'Collection not found' } });

    await expect(fetchCollection(3, 99)).rejects.toEqual({
      statusCode: 404,
      message: 'Collection not found',
    });
  });
});

describe('updateCollection', () => {
  it('puts the new name with both ids in the path', async () => {
    const renamed = { ...collection, name: 'Winter Collection' };
    mocked.put.mockResolvedValue({ data: { data: renamed, message: 'OK', timestamp: '' } });

    await expect(updateCollection(3, 7, { name: 'Winter Collection' })).resolves.toEqual(renamed);
    expect(mocked.put).toHaveBeenCalledWith({
      url: '/api/libraries/{libraryId}/collections/update/{id}',
      path: { libraryId: 3, id: 7 },
      body: { name: 'Winter Collection' },
    });
  });

  it('throws when the API rejects the name', async () => {
    mocked.put.mockResolvedValue({ error: { statusCode: 422, message: 'name is too long' } });

    await expect(updateCollection(3, 7, { name: 'x' })).rejects.toEqual({
      statusCode: 422,
      message: 'name is too long',
    });
  });
});

describe('deleteCollection', () => {
  it('sends both ids in the path and reads the empty body as text', async () => {
    mocked.delete.mockResolvedValue({});

    await expect(deleteCollection(3, 7)).resolves.toBeUndefined();
    expect(mocked.delete).toHaveBeenCalledWith({
      url: '/api/libraries/{libraryId}/collections/delete/{id}',
      path: { libraryId: 3, id: 7 },
      parseAs: 'text',
    });
  });

  it('throws when the collection cannot be deleted', async () => {
    mocked.delete.mockResolvedValue({ error: { statusCode: 403, message: 'Forbidden' } });

    await expect(deleteCollection(3, 7)).rejects.toEqual({
      statusCode: 403,
      message: 'Forbidden',
    });
  });
});

describe('reorderCollection', () => {
  it('patches the neighbours of the moved collection', async () => {
    mocked.patch.mockResolvedValue({ data: { data: collection, message: 'OK', timestamp: '' } });

    await reorderCollection(3, {
      collectionId: 7,
      prevId: 5,
      prevOrder: 1,
      nextId: 9,
      nextOrder: 2,
    });

    expect(mocked.patch).toHaveBeenCalledWith({
      url: '/api/libraries/{libraryId}/collections/reorder',
      path: { libraryId: '3' },
      body: { collectionId: 7, prevId: 5, prevOrder: 1, nextId: 9, nextOrder: 2 },
    });
  });

  it('throws the API error', async () => {
    mocked.patch.mockResolvedValue({ error: { statusCode: 422, message: 'Invalid order' } });

    await expect(reorderCollection(3, { collectionId: 7 })).rejects.toEqual({
      statusCode: 422,
      message: 'Invalid order',
    });
  });
});

describe('addCollectionTags', () => {
  it('sends the whole tag set and returns the tags the API stored', async () => {
    const tags = [{ id: 1, name: 'Summer' }];
    mocked.post.mockResolvedValue({ data: { data: tags, message: 'OK', timestamp: '' } });

    await expect(addCollectionTags(3, 7, { tagIds: [1] })).resolves.toEqual(tags);
    expect(mocked.post).toHaveBeenCalledWith({
      url: '/api/libraries/{libraryId}/collections/add-tags/{id}',
      path: { libraryId: 3, id: 7 },
      body: { tagIds: [1] },
    });
  });

  it('passes a new tag name alongside the kept ids', async () => {
    mocked.post.mockResolvedValue({ data: { data: [], message: 'OK', timestamp: '' } });

    await addCollectionTags(3, 7, { tagIds: [1, 2], tagName: 'Holiday' });

    expect(mocked.post).toHaveBeenCalledWith({
      url: '/api/libraries/{libraryId}/collections/add-tags/{id}',
      path: { libraryId: 3, id: 7 },
      body: { tagIds: [1, 2], tagName: 'Holiday' },
    });
  });

  it('throws the API error', async () => {
    mocked.post.mockResolvedValue({ error: { statusCode: 422, message: 'Invalid tag' } });

    await expect(addCollectionTags(3, 7, { tagName: '' })).rejects.toEqual({
      statusCode: 422,
      message: 'Invalid tag',
    });
  });
});
