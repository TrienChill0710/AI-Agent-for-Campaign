import { beforeEach, describe, expect, it, vi } from 'vitest';
import { OBJECT_LIBRARY_PAGE_SIZE } from '@/constants/artworkObject.constants';
import { Order } from '@/lib/api/types.gen';

const sdk = vi.hoisted(() => ({
  artworkObjectControllerFindAll: vi.fn(),
  artworkObjectControllerFindAllInFolder: vi.fn(),
  artworkObjectControllerRemoveFromFolder: vi.fn(),
}));

vi.mock('@/lib/api/sdk.gen', () => ({ ArtworkObject: sdk }));

import {
  fetchArtworkObjectRootPage,
  fetchArtworkObjectsInFolderPage,
  removeArtworkObjectsFromFolder,
} from '@/lib/artwork/artworkObjectFolderBrowseApi';

const row = (id: number, type: 'FOLDER' | 'OBJECT', folderId?: number) => ({
  id,
  shopId: 1,
  type,
  name: `${type} ${id}`,
  folderId,
  objectCount: type === 'FOLDER' ? 2 : undefined,
  createdAt: '2026-10-01T00:00:00.000Z',
  updatedAt: '2026-10-02T00:00:00.000Z',
});

function page<T>(data: T[], currentPage: number, totalPages: number) {
  return {
    data: {
      data: {
        data,
        pagination: { limit: 20, currentPage, totalPages, totalRecords: data.length },
      },
    },
  };
}

beforeEach(() => {
  for (const fn of Object.values(sdk)) fn.mockReset();
});

describe('fetchArtworkObjectRootPage', () => {
  it('maps folders and loose objects and drops objects that live in a folder', async () => {
    sdk.artworkObjectControllerFindAll.mockResolvedValue(
      page([row(1, 'FOLDER'), row(2, 'OBJECT'), row(3, 'OBJECT', 1)], 1, 2),
    );

    const result = await fetchArtworkObjectRootPage({ page: 1 });

    expect(result.items.map((item) => item.id)).toEqual(['folder-1', 'object-2']);
    expect(result.items[0]).toMatchObject({ kind: 'folder', serverId: 1, objectCount: 2 });
    expect(result.nextPage).toBe(2);
    expect(sdk.artworkObjectControllerFindAll).toHaveBeenCalledWith(
      expect.objectContaining({
        query: {
          page: 1,
          limit: OBJECT_LIBRARY_PAGE_SIZE,
          search: undefined,
          orderBy: 'createdAt',
          orderDirection: Order.DESC,
          type: 'ALL',
        },
      }),
    );
  });

  it('maps the type filter and sort to the API', async () => {
    sdk.artworkObjectControllerFindAll.mockResolvedValue(page([], 1, 1));

    await fetchArtworkObjectRootPage({
      page: 3,
      search: ' cat ',
      sortBy: 'alphabetical_asc',
      typeFilter: 'folder',
    });

    expect(sdk.artworkObjectControllerFindAll).toHaveBeenCalledWith(
      expect.objectContaining({
        query: expect.objectContaining({
          page: 3,
          search: 'cat',
          orderBy: 'name',
          orderDirection: Order.ASC,
          type: 'FOLDER',
        }),
      }),
    );
  });
});

describe('fetchArtworkObjectsInFolderPage', () => {
  it("requests the folder's objects with the search and sort", async () => {
    sdk.artworkObjectControllerFindAllInFolder.mockResolvedValue(page([row(5, 'OBJECT', 9)], 1, 1));

    const result = await fetchArtworkObjectsInFolderPage(9, {
      page: 1,
      search: 'logo',
      sortBy: 'last_viewed',
    });

    expect(result.items).toEqual([
      expect.objectContaining({ id: 'object-5', kind: 'object', folderId: 'folder-9' }),
    ]);
    expect(result.nextPage).toBeUndefined();
    expect(sdk.artworkObjectControllerFindAllInFolder).toHaveBeenCalledWith(
      expect.objectContaining({
        path: { id: 9 },
        query: expect.objectContaining({
          page: 1,
          search: 'logo',
          orderBy: 'lastUsedAt',
          orderDirection: Order.DESC,
        }),
      }),
    );
  });
});

describe('removeArtworkObjectsFromFolder', () => {
  it('sends the object ids and their expected folder and returns the batch result', async () => {
    const result = { successCount: 2, failedCount: 0 };
    sdk.artworkObjectControllerRemoveFromFolder.mockResolvedValue({ data: { data: result } });

    await expect(removeArtworkObjectsFromFolder([4, 5], 9)).resolves.toEqual(result);
    expect(sdk.artworkObjectControllerRemoveFromFolder).toHaveBeenCalledWith({
      body: { objectIds: [4, 5], folderId: 9 },
      throwOnError: true,
    });
  });
});
