import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/api/client.gen', () => ({
  client: { get: vi.fn() },
}));

import { client } from '@/lib/api/client.gen';
import { searchAssetList } from '@/lib/services/assetListSearch.service';

const get = (client as unknown as { get: ReturnType<typeof vi.fn> }).get;
const pagination = { limit: 20, currentPage: 1, totalRecords: 1, totalPages: 1 };
const reply = (rows: unknown[]) => ({
  data: { data: { data: rows, pagination } },
  error: undefined,
});

beforeEach(() => vi.clearAllMocks());

describe('searchAssetList', () => {
  it('searches the library list with the asset type at the root', async () => {
    const row = {
      kind: 'collection',
      id: 5,
      name: 'Summer Beach',
      assetType: 'clipart',
      libraryId: 4,
    };
    get.mockResolvedValue(reply([row]));

    await expect(searchAssetList({ type: 'clipart' }, 'summer')).resolves.toEqual({
      rows: [row],
      pagination,
    });
    expect(get).toHaveBeenCalledWith({
      url: '/api/libraries/list',
      query: { type: 'clipart', text: 'summer', page: 1, limit: 20, orderDirection: 'DESC' },
    });
  });

  it('searches the collection list inside a library', async () => {
    get.mockResolvedValue(reply([]));

    await searchAssetList({ type: 'vector', libraryId: 4 }, 'sun', 2);
    expect(get).toHaveBeenCalledWith({
      url: '/api/libraries/{libraryId}/collections/list',
      path: { libraryId: 4 },
      query: { text: 'sun', page: 2, limit: 20, orderDirection: 'DESC' },
    });
  });

  it("searches the item list of the asset's type inside a collection, marking rows as items", async () => {
    get.mockResolvedValue(reply([{ id: 9, name: 'Sun' }]));

    const { rows } = await searchAssetList(
      { type: 'pattern', libraryId: 4, collectionId: 6 },
      'sun',
    );
    expect(get).toHaveBeenCalledWith({
      url: '/api/libraries/{libraryId}/collections/{collectionId}/patterns/list',
      path: { libraryId: 4, collectionId: 6 },
      query: { text: 'sun', page: 1, limit: 20, orderDirection: 'DESC' },
    });
    expect(rows).toEqual([
      { id: 9, name: 'Sun', assetType: 'pattern', kind: 'item', libraryId: 4, collectionId: 6 },
    ]);
  });

  it('sends the screen sort as orderBy and orderDirection', async () => {
    get.mockResolvedValue(reply([]));
    await searchAssetList({ type: 'clipart' }, 'sun', 1, 20, {
      orderBy: 'name',
      orderDirection: 'ASC',
    });
    expect(get).toHaveBeenLastCalledWith(
      expect.objectContaining({
        query: expect.objectContaining({ orderBy: 'name', orderDirection: 'ASC' }),
      }),
    );
  });

  it('throws what the API rejects with', async () => {
    get.mockResolvedValue({ data: undefined, error: { message: 'Forbidden' } });
    await expect(searchAssetList({ type: 'clipart', libraryId: 99 }, 'x')).rejects.toEqual({
      message: 'Forbidden',
    });
  });
});
