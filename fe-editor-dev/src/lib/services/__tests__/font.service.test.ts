import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/api/client.gen', () => ({
  client: { get: vi.fn(), post: vi.fn(), put: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}));

import { client } from '@/lib/api/client.gen';
import {
  createFonts,
  deleteFont,
  fetchFont,
  fetchFonts,
  reorderFont,
  searchFonts,
  updateFont,
} from '@/lib/services/font.service';

const mocked = client as unknown as {
  get: ReturnType<typeof vi.fn>;
  post: ReturnType<typeof vi.fn>;
  put: ReturnType<typeof vi.fn>;
  patch: ReturnType<typeof vi.fn>;
  delete: ReturnType<typeof vi.fn>;
};

const font = {
  id: 90,
  name: 'Roboto Bold',
  collectionId: 7,
  normalizedName: 'roboto-bold',
  familyName: 'Roboto',
  weightName: 'Bold',
  weightValue: 700,
  style: 'normal',
  format: 'ttf',
  postscriptName: 'Roboto-Bold',
  originalFilename: 'roboto-bold.ttf',
  numericalOrder: 1000,
  media: {
    id: 11,
    fileUrl: 'https://cdn/roboto-bold.ttf',
    fileName: 'roboto-bold.ttf',
    mimeType: 'font/ttf',
    fileSize: 1,
  },
  thumbnailMedia: null,
  createdAt: '',
  updatedAt: '',
};

const apiError = { statusCode: 404, message: 'Font not found' };
const ok = (data: unknown) => ({ data: { data, message: 'OK', timestamp: '' } });

beforeEach(() => vi.clearAllMocks());

describe('fetchFonts', () => {
  const pagination = { limit: 20, currentPage: 1, totalRecords: 1, totalPages: 1 };

  it('reads one page of fonts under the library and collection', async () => {
    mocked.get.mockResolvedValue(ok({ data: [font], pagination, timestamp: '' }));

    await expect(
      fetchFonts({ libraryId: '3', collectionId: '7', page: 2, limit: 20 }),
    ).resolves.toEqual({ items: [font], pagination });
    expect(mocked.get).toHaveBeenCalledWith({
      url: '/api/libraries/{libraryId}/collections/{collectionId}/fonts/list',
      path: { libraryId: 3, collectionId: 7 },
      query: { page: 2, limit: 20 },
    });
  });

  it('sends the sort only when given', async () => {
    mocked.get.mockResolvedValue(ok({ data: [], pagination, timestamp: '' }));

    await fetchFonts({ libraryId: 3, collectionId: 7, orderBy: 'name', orderDirection: 'ASC' });
    expect(mocked.get).toHaveBeenCalledWith(
      expect.objectContaining({
        query: { page: 1, limit: 10, orderBy: 'name', orderDirection: 'ASC' },
      }),
    );
  });

  it('throws the API error', async () => {
    mocked.get.mockResolvedValue({ error: apiError });

    await expect(fetchFonts({ libraryId: 3, collectionId: 7 })).rejects.toEqual(apiError);
  });
});

describe('createFonts', () => {
  it('posts every font in one body', async () => {
    mocked.post.mockResolvedValue(ok([font]));
    const fonts = [
      {
        name: 'Roboto Bold',
        mediaId: 11,
        familyName: 'Roboto',
        weightName: 'Bold',
        weightValue: 700,
        style: 'normal',
        postscriptName: 'Roboto-Bold',
        originalFilename: 'roboto-bold.ttf',
      },
    ];

    await expect(createFonts('3', '7', fonts)).resolves.toEqual([font]);
    expect(mocked.post).toHaveBeenCalledWith({
      url: '/api/libraries/{libraryId}/collections/{collectionId}/fonts/create',
      path: { libraryId: 3, collectionId: 7 },
      body: { fonts },
    });
  });

  it('throws the API error', async () => {
    mocked.post.mockResolvedValue({ error: apiError });

    await expect(createFonts(3, 7, [{ name: 'a', mediaId: 1 }])).rejects.toEqual(apiError);
  });
});

describe('searchFonts', () => {
  it('reads the matches by text', async () => {
    mocked.get.mockResolvedValue(ok({ fonts: [font] }));

    await expect(searchFonts('3', '7', 'rob')).resolves.toEqual([font]);
    expect(mocked.get).toHaveBeenCalledWith({
      url: '/api/libraries/{libraryId}/collections/{collectionId}/fonts/search',
      path: { libraryId: 3, collectionId: 7 },
      query: { text: 'rob' },
    });
  });

  it('throws the API error', async () => {
    mocked.get.mockResolvedValue({ error: apiError });

    await expect(searchFonts(3, 7, 'rob')).rejects.toEqual(apiError);
  });
});

describe('fetchFont', () => {
  it('reads one font', async () => {
    mocked.get.mockResolvedValue(ok(font));

    await expect(fetchFont('3', 7, '90')).resolves.toEqual(font);
    expect(mocked.get).toHaveBeenCalledWith({
      url: '/api/libraries/{libraryId}/collections/{collectionId}/fonts/{id}',
      path: { libraryId: 3, collectionId: 7, id: 90 },
    });
  });

  it('throws the API error', async () => {
    mocked.get.mockResolvedValue({ error: apiError });

    await expect(fetchFont(3, 7, 999)).rejects.toEqual(apiError);
  });
});

describe('updateFont', () => {
  it('puts the changed fields', async () => {
    mocked.put.mockResolvedValue(ok(font));
    const body = { name: 'Roboto', weightName: 'Bold', weightValue: 700, thumbnailMediaId: null };

    await expect(updateFont('3', 7, '90', body)).resolves.toEqual(font);
    expect(mocked.put).toHaveBeenCalledWith({
      url: '/api/libraries/{libraryId}/collections/{collectionId}/fonts/update/{id}',
      path: { libraryId: 3, collectionId: 7, id: 90 },
      body,
    });
  });

  it('throws the API error', async () => {
    mocked.put.mockResolvedValue({ error: apiError });

    await expect(updateFont(3, 7, 90, { name: 'x' })).rejects.toEqual(apiError);
  });
});

describe('deleteFont', () => {
  it('deletes the font and reads the empty body as text', async () => {
    mocked.delete.mockResolvedValue({ data: '' });

    await expect(deleteFont('3', '7', '90')).resolves.toBeUndefined();
    expect(mocked.delete).toHaveBeenCalledWith({
      url: '/api/libraries/{libraryId}/collections/{collectionId}/fonts/delete/{id}',
      path: { libraryId: 3, collectionId: 7, id: 90 },
      parseAs: 'text',
    });
  });

  it('throws the API error', async () => {
    mocked.delete.mockResolvedValue({ error: apiError });

    await expect(deleteFont(3, 7, 999)).rejects.toEqual(apiError);
  });
});

describe('reorderFont', () => {
  it('patches the neighbour payload', async () => {
    mocked.patch.mockResolvedValue(ok(font));
    const body = { fontId: 90, prevId: 1, prevOrder: 10, nextId: 2, nextOrder: 20 };

    await expect(reorderFont('3', '7', body)).resolves.toEqual(font);
    expect(mocked.patch).toHaveBeenCalledWith({
      url: '/api/libraries/{libraryId}/collections/{collectionId}/fonts/reorder',
      path: { libraryId: 3, collectionId: 7 },
      body,
    });
  });

  it('throws the API error', async () => {
    mocked.patch.mockResolvedValue({ error: apiError });

    await expect(reorderFont(3, 7, { fontId: 999 })).rejects.toEqual(apiError);
  });
});
