import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/api/client.gen', () => ({
  client: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}));

import { client } from '@/lib/api/client.gen';
import {
  createLibrary,
  deleteLibrary,
  duplicateLibrary,
  fetchLibraries,
  fetchLibrary,
  updateLibrary,
  searchLibraries,
} from '@/lib/services/library.service';

const mocked = client as unknown as {
  get: ReturnType<typeof vi.fn>;
  post: ReturnType<typeof vi.fn>;
  put: ReturnType<typeof vi.fn>;
  delete: ReturnType<typeof vi.fn>;
};

const library = {
  id: 12,
  shopId: 1,
  name: 'Halloween Pack',
  assetType: 'clipart',
  collectionsCount: 0,
  itemsCount: 0,
  previewItems: [],
  createdAt: '',
  updatedAt: '',
};

beforeEach(() => vi.clearAllMocks());

describe('createLibrary', () => {
  it('posts the name and the asset type the API requires', async () => {
    mocked.post.mockResolvedValue({ data: { data: library, message: 'OK', timestamp: '' } });

    await expect(createLibrary({ name: 'Halloween Pack', type: 'clipart' })).resolves.toEqual(
      library,
    );
    expect(mocked.post).toHaveBeenCalledWith({
      url: '/api/libraries/create',
      body: { name: 'Halloween Pack', type: 'clipart' },
    });
  });

  it('throws the API error instead of returning undefined', async () => {
    mocked.post.mockResolvedValue({
      error: { statusCode: 422, message: 'type should not be empty' },
    });

    await expect(createLibrary({ name: 'X', type: 'vector' })).rejects.toEqual({
      statusCode: 422,
      message: 'type should not be empty',
    });
  });
});

describe('fetchLibraries', () => {
  const pagination = { limit: 8, currentPage: 1, totalRecords: 1, totalPages: 1 };

  it('sends the required asset type plus paging', async () => {
    mocked.get.mockResolvedValue({
      data: { data: { data: [library], pagination, timestamp: '' }, message: 'OK', timestamp: '' },
    });

    const result = await fetchLibraries({ type: 'clipart', page: 2, limit: 8 });

    expect(mocked.get).toHaveBeenCalledWith({
      url: '/api/libraries/list',
      query: { type: 'clipart', page: 2, limit: 8 },
    });
    expect(result).toEqual({ libraries: [library], pagination });
  });

  it('adds ordering only when asked for', async () => {
    mocked.get.mockResolvedValue({
      data: { data: { data: [], pagination, timestamp: '' }, message: 'OK', timestamp: '' },
    });

    await fetchLibraries({ type: 'vector', orderBy: 'name', orderDirection: 'ASC' });

    expect(mocked.get).toHaveBeenCalledWith({
      url: '/api/libraries/list',
      query: { type: 'vector', page: 1, limit: 10, orderBy: 'name', orderDirection: 'ASC' },
    });
  });

  it('throws the API error', async () => {
    mocked.get.mockResolvedValue({ error: { statusCode: 401, message: 'Unauthorized' } });

    await expect(fetchLibraries({ type: 'clipart' })).rejects.toEqual({
      statusCode: 401,
      message: 'Unauthorized',
    });
  });
});

describe('searchLibraries', () => {
  it('sends both required query params and unwraps the three groups', async () => {
    const matches = { libraries: [], collections: [], items: [] };
    mocked.get.mockResolvedValue({ data: { data: matches, message: 'OK', timestamp: '' } });

    await expect(searchLibraries('clipart', 'summer')).resolves.toEqual(matches);
    expect(mocked.get).toHaveBeenCalledWith({
      url: '/api/libraries/search',
      query: { type: 'clipart', text: 'summer' },
    });
  });

  it('reads a rejected keyword as no matches, and still throws on other errors', async () => {
    mocked.get.mockResolvedValue({ error: { message: 'Bad Request' }, response: { status: 400 } });
    await expect(searchLibraries('clipart', 'x'.repeat(500))).resolves.toEqual({
      libraries: [],
      collections: [],
      items: [],
    });

    mocked.get.mockResolvedValue({ error: { message: 'Boom' }, response: { status: 500 } });
    await expect(searchLibraries('clipart', 'summer')).rejects.toEqual({ message: 'Boom' });
  });
});

describe('duplicateLibrary', () => {
  it('posts to the duplicate path with no body', async () => {
    const copy = { ...library, id: 13, name: 'Halloween Pack (1)' };
    mocked.post.mockResolvedValue({ data: { data: copy, message: 'OK', timestamp: '' } });

    await expect(duplicateLibrary(12)).resolves.toEqual(copy);
    expect(mocked.post).toHaveBeenCalledWith({
      url: '/api/libraries/duplicate/{id}',
      path: { id: '12' },
    });
  });

  it('throws when the library is gone', async () => {
    mocked.post.mockResolvedValue({ error: { statusCode: 404, message: 'Library not found' } });

    await expect(duplicateLibrary(99)).rejects.toEqual({
      statusCode: 404,
      message: 'Library not found',
    });
  });
});

describe('fetchLibrary', () => {
  it('reads one library by id, including its collections', async () => {
    const detail = {
      ...library,
      collections: [
        {
          id: 5,
          name: 'Outline',
          libraryId: 12,
          itemsCount: 8,
          previewItems: [],
          createdAt: '',
          updatedAt: '',
        },
      ],
    };
    mocked.get.mockResolvedValue({ data: { data: detail, message: 'OK', timestamp: '' } });

    await expect(fetchLibrary('12')).resolves.toEqual(detail);
    expect(mocked.get).toHaveBeenCalledWith({
      url: '/api/libraries/{id}',
      path: { id: '12' },
    });
  });

  it('throws on a missing library', async () => {
    mocked.get.mockResolvedValue({ error: { statusCode: 404, message: 'Library not found' } });

    await expect(fetchLibrary(42)).rejects.toEqual({
      statusCode: 404,
      message: 'Library not found',
    });
  });
});

describe('updateLibrary', () => {
  it('puts the new name to the update path', async () => {
    const renamed = { ...library, name: 'Winter Pack' };
    mocked.put.mockResolvedValue({ data: { data: renamed, message: 'OK', timestamp: '' } });

    await expect(updateLibrary(12, { name: 'Winter Pack' })).resolves.toEqual(renamed);
    expect(mocked.put).toHaveBeenCalledWith({
      url: '/api/libraries/update/{id}',
      path: { id: '12' },
      body: { name: 'Winter Pack' },
    });
  });

  it('throws when the API rejects the name', async () => {
    mocked.put.mockResolvedValue({ error: { statusCode: 422, message: 'name is too long' } });

    await expect(updateLibrary(12, { name: 'x' })).rejects.toEqual({
      statusCode: 422,
      message: 'name is too long',
    });
  });
});

describe('deleteLibrary', () => {
  it('sends the id in the path and expects no content back', async () => {
    mocked.delete.mockResolvedValue({});

    await expect(deleteLibrary(12)).resolves.toBeUndefined();
    expect(mocked.delete).toHaveBeenCalledWith({
      url: '/api/libraries/delete/{id}',
      path: { id: '12' },
      parseAs: 'text',
    });
  });

  it('throws when the library cannot be deleted', async () => {
    mocked.delete.mockResolvedValue({ error: { statusCode: 403, message: 'Forbidden' } });

    await expect(deleteLibrary(12)).rejects.toEqual({ statusCode: 403, message: 'Forbidden' });
  });
});

describe('apiErrorMessage', () => {
  it('prefers the field-level message the API returns in details', async () => {
    const { apiErrorMessage } = await import('@/utils/apiError.util');

    expect(
      apiErrorMessage(
        {
          timestamp: '',
          statusCode: 422,
          error: 'Unprocessable Entity',
          message: 'Validation failed',
          details: [{ property: 'name', code: 'maxLength', message: 'name is too long' }],
        },
        'fallback',
      ),
    ).toBe('name is too long');
  });

  it('falls back when the rejection is not an API error', async () => {
    const { apiErrorMessage } = await import('@/utils/apiError.util');

    expect(apiErrorMessage(new Error('network down'), 'fallback')).toBe('fallback');
  });
});
