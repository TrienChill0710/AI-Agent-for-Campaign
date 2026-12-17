import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/api/client.gen', () => ({
  client: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}));

import { client } from '@/lib/api/client.gen';
import { createTag, deleteTag, fetchTag, fetchTags, updateTag } from '@/lib/services/tag.service';

const mocked = client as unknown as {
  get: ReturnType<typeof vi.fn>;
  post: ReturnType<typeof vi.fn>;
  put: ReturnType<typeof vi.fn>;
  delete: ReturnType<typeof vi.fn>;
};

const tag = { id: 4, name: 'summer' };

beforeEach(() => vi.clearAllMocks());

describe('fetchTags', () => {
  const pagination = { limit: 20, currentPage: 1, totalRecords: 1, totalPages: 1 };

  it('asks for 20 a page instead of the API default of 10', async () => {
    mocked.get.mockResolvedValue({
      data: { data: { data: [tag], pagination, timestamp: '' }, message: 'OK', timestamp: '' },
    });

    await expect(fetchTags()).resolves.toEqual({ tags: [tag], pagination });
    expect(mocked.get).toHaveBeenCalledWith({
      url: '/api/tags/list',
      query: { page: 1, limit: 20 },
    });
  });

  it('adds search and ordering only when asked for', async () => {
    mocked.get.mockResolvedValue({
      data: { data: { data: [], pagination, timestamp: '' }, message: 'OK', timestamp: '' },
    });

    await fetchTags({ page: 3, limit: 50, search: 'sum', orderBy: 'name', orderDirection: 'ASC' });

    expect(mocked.get).toHaveBeenCalledWith({
      url: '/api/tags/list',
      query: { page: 3, limit: 50, search: 'sum', orderBy: 'name', orderDirection: 'ASC' },
    });
  });

  it('throws the API error instead of returning undefined', async () => {
    mocked.get.mockResolvedValue({ error: { statusCode: 401, message: 'Unauthorized' } });

    await expect(fetchTags()).rejects.toEqual({ statusCode: 401, message: 'Unauthorized' });
  });
});

describe('createTag', () => {
  it('posts the name and unwraps the created tag', async () => {
    mocked.post.mockResolvedValue({ data: { data: tag, message: 'OK', timestamp: '' } });

    await expect(createTag({ name: 'summer' })).resolves.toEqual(tag);
    expect(mocked.post).toHaveBeenCalledWith({
      url: '/api/tags/create',
      body: { name: 'summer' },
    });
  });

  it('throws the API error', async () => {
    mocked.post.mockResolvedValue({
      error: { statusCode: 422, message: 'name should not be empty' },
    });

    await expect(createTag({ name: '' })).rejects.toEqual({
      statusCode: 422,
      message: 'name should not be empty',
    });
  });
});

describe('fetchTag', () => {
  it('sends only id, not the shopId the spec wrongly marks required', async () => {
    mocked.get.mockResolvedValue({ data: { data: tag, message: 'OK', timestamp: '' } });

    await expect(fetchTag(4)).resolves.toEqual(tag);
    expect(mocked.get).toHaveBeenCalledWith({
      url: '/api/tags/{id}',
      path: { id: '4' },
    });
  });
});

describe('updateTag', () => {
  it('puts the new name at the update path', async () => {
    const renamed = { ...tag, name: 'winter' };
    mocked.put.mockResolvedValue({ data: { data: renamed, message: 'OK', timestamp: '' } });

    await expect(updateTag(4, { name: 'winter' })).resolves.toEqual(renamed);
    expect(mocked.put).toHaveBeenCalledWith({
      url: '/api/tags/update/{id}',
      path: { id: '4' },
      body: { name: 'winter' },
    });
  });

  it('throws the API error', async () => {
    mocked.put.mockResolvedValue({ error: { statusCode: 404, message: 'Tag not found' } });

    await expect(updateTag(99, { name: 'x' })).rejects.toEqual({
      statusCode: 404,
      message: 'Tag not found',
    });
  });
});

describe('deleteTag', () => {
  it('reads the empty 200 body as text so the JSON parser does not choke', async () => {
    mocked.delete.mockResolvedValue({});

    await expect(deleteTag(4)).resolves.toBeUndefined();
    expect(mocked.delete).toHaveBeenCalledWith({
      url: '/api/tags/delete/{id}',
      path: { id: '4' },
      parseAs: 'text',
    });
  });

  it('throws the API error', async () => {
    mocked.delete.mockResolvedValue({ error: { statusCode: 404, message: 'Tag not found' } });

    await expect(deleteTag(99)).rejects.toEqual({ statusCode: 404, message: 'Tag not found' });
  });
});
