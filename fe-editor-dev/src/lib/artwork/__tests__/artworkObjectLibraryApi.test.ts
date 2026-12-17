import { beforeEach, describe, expect, it, vi } from 'vitest';
import { OBJECT_LIBRARY_PAGE_SIZE } from '@/constants/artworkObject.constants';
import { Order, type ArtworkObjectResponseDto } from '@/lib/api/types.gen';

const sdk = vi.hoisted(() => ({
  artworkObjectControllerFindPanel: vi.fn(),
  artworkObjectControllerFindAll: vi.fn(),
  artworkObjectControllerUpdate: vi.fn(),
  artworkObjectControllerUpdateFolder: vi.fn(),
  artworkObjectControllerDuplicate: vi.fn(),
  artworkObjectControllerRemove: vi.fn(),
}));

vi.mock('@/lib/api/sdk.gen', () => ({ ArtworkObject: sdk }));

import {
  deleteArtworkObjectEntries,
  duplicateArtworkObjectEntries,
  fetchAllArtworkObjectFolders,
  fetchArtworkObjectFoldersPage,
  fetchArtworkObjectsPage,
  objectResponseToItem,
  renameArtworkObjectEntry,
} from '@/lib/artwork/artworkObjectLibraryApi';
import type { ArtworkObjectFolder, ArtworkObjectItem } from '@/stores/artwork/objectStore';

function objectDto(id: number, overrides: Partial<ArtworkObjectResponseDto> = {}) {
  return {
    id,
    shopId: 1,
    type: 'OBJECT' as const,
    name: `Object ${id}`,
    objectType: 'IMAGE',
    layerCount: 1,
    createdAt: '2026-10-01T00:00:00.000Z',
    updatedAt: '2026-10-02T00:00:00.000Z',
    ...overrides,
  };
}

function page<T>(data: T[], currentPage: number, totalPages: number) {
  return {
    data: {
      data: {
        data,
        pagination: {
          limit: 100,
          currentPage,
          totalPages,
          totalRecords: data.length,
          nextPage: currentPage < totalPages ? currentPage + 1 : undefined,
        },
      },
    },
  };
}

const objectEntry = { id: 'object-3', serverId: 3, kind: 'object' } as ArtworkObjectItem;
const folderEntry = { id: 'folder-3', serverId: 3, kind: 'folder' } as ArtworkObjectFolder;

beforeEach(() => {
  for (const fn of Object.values(sdk)) fn.mockReset();
});

describe('objectResponseToItem', () => {
  it('namespaces ids by kind and converts dates to timestamps', () => {
    const item = objectResponseToItem(
      objectDto(5, {
        folderId: 9,
        thumbnail: 'https://cdn/t.webp',
        lastUsedAt: '2026-10-05T00:00:00.000Z',
      }),
    );
    expect(item).toMatchObject({
      id: 'object-5',
      serverId: 5,
      folderId: 'folder-9',
      thumbnailUrl: 'https://cdn/t.webp',
      createdAt: Date.parse('2026-10-01T00:00:00.000Z'),
      lastViewedAt: Date.parse('2026-10-05T00:00:00.000Z'),
    });
  });

  it('falls back to createdAt when the object was never placed', () => {
    const item = objectResponseToItem(objectDto(5));
    expect(item.folderId).toBeNull();
    expect(item.lastViewedAt).toBe(item.createdAt);
  });
});

describe('fetchArtworkObjectsPage', () => {
  it('requests one page newest-first by default and returns the next page', async () => {
    sdk.artworkObjectControllerFindPanel.mockResolvedValueOnce(page([objectDto(1)], 1, 2));

    const result = await fetchArtworkObjectsPage({ page: 1 });

    expect(result.items.map((item) => item.id)).toEqual(['object-1']);
    expect(result.nextPage).toBe(2);
    expect(sdk.artworkObjectControllerFindPanel.mock.calls[0][0].query).toEqual({
      page: 1,
      limit: OBJECT_LIBRARY_PAGE_SIZE,
      search: undefined,
      orderBy: 'createdAt',
      orderDirection: Order.DESC,
    });
  });

  it('sends the trimmed search and maps the sort key to the API order', async () => {
    sdk.artworkObjectControllerFindPanel.mockResolvedValueOnce(page([], 1, 1));

    const result = await fetchArtworkObjectsPage({
      page: 3,
      search: '  logo ',
      sortBy: 'alphabetical_asc',
    });

    expect(result.nextPage).toBeUndefined();
    expect(sdk.artworkObjectControllerFindPanel.mock.calls[0][0].query).toMatchObject({
      page: 3,
      search: 'logo',
      orderBy: 'name',
      orderDirection: Order.ASC,
    });
  });

  it('derives the next page from currentPage/totalPages when the backend omits nextPage', async () => {
    const response = page([objectDto(1)], 1, 2);
    delete response.data.data.pagination.nextPage;
    sdk.artworkObjectControllerFindPanel.mockResolvedValueOnce(response);

    expect((await fetchArtworkObjectsPage({ page: 1 })).nextPage).toBe(2);
  });
});

describe('fetchArtworkObjectFoldersPage', () => {
  it('requests one page of folders with the search and sort', async () => {
    sdk.artworkObjectControllerFindAll.mockResolvedValueOnce(
      page([{ ...objectDto(4), type: 'FOLDER', name: 'Logos', objectCount: 7 }], 1, 1),
    );

    const result = await fetchArtworkObjectFoldersPage({
      page: 1,
      search: 'lo',
      sortBy: 'last_viewed',
    });

    expect(sdk.artworkObjectControllerFindAll.mock.calls[0][0].query).toMatchObject({
      type: 'FOLDER',
      search: 'lo',
      orderBy: 'lastUsedAt',
      orderDirection: Order.DESC,
    });
    expect(result.items[0]).toMatchObject({ id: 'folder-4', kind: 'folder', objectCount: 7 });
    expect(result.nextPage).toBeUndefined();
  });
});

describe('fetchAllArtworkObjectFolders', () => {
  it('walks every folder page for the move picker', async () => {
    sdk.artworkObjectControllerFindAll
      .mockResolvedValueOnce(page([{ ...objectDto(1), type: 'FOLDER' }], 1, 2))
      .mockResolvedValueOnce(page([{ ...objectDto(2), type: 'FOLDER' }], 2, 2));

    const folders = await fetchAllArtworkObjectFolders();

    expect(folders.map((folder) => folder.id)).toEqual(['folder-1', 'folder-2']);
    expect(sdk.artworkObjectControllerFindAll.mock.calls[1][0].query).toMatchObject({
      page: 2,
      limit: 100,
    });
  });

  it('requests folders only and keeps the server object count', async () => {
    sdk.artworkObjectControllerFindAll.mockResolvedValueOnce(
      page([{ ...objectDto(4), type: 'FOLDER', name: 'Logos', objectCount: 7 }], 1, 1),
    );

    const [folder] = await fetchAllArtworkObjectFolders();

    expect(sdk.artworkObjectControllerFindAll.mock.calls[0][0].query.type).toBe('FOLDER');
    expect(folder).toMatchObject({ id: 'folder-4', kind: 'folder', name: 'Logos', objectCount: 7 });
  });
});

describe('mutations', () => {
  it('renames through the endpoint matching the entry kind', async () => {
    await renameArtworkObjectEntry(objectEntry, 'New');
    await renameArtworkObjectEntry(folderEntry, 'Folder');

    expect(sdk.artworkObjectControllerUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ path: { id: 3 }, body: { name: 'New' } }),
    );
    expect(sdk.artworkObjectControllerUpdateFolder).toHaveBeenCalledWith(
      expect.objectContaining({ path: { id: 3 }, body: { name: 'Folder' } }),
    );
  });

  it('splits entries with the same server id into objectIds and folderIds', async () => {
    sdk.artworkObjectControllerRemove.mockResolvedValue({
      data: { data: { successCount: 2, failedCount: 0 } },
    });

    await deleteArtworkObjectEntries([objectEntry, folderEntry]);

    expect(sdk.artworkObjectControllerRemove.mock.calls[0][0].body).toEqual({
      objectIds: [3],
      folderIds: [3],
    });
  });

  it('leaves out objects whose folder is deleted in the same batch (the cascade removes them)', async () => {
    sdk.artworkObjectControllerRemove.mockResolvedValue({
      data: { data: { successCount: 2, failedCount: 0 } },
    });
    const folder = { id: 'folder-8', serverId: 8, kind: 'folder' } as ArtworkObjectFolder;
    const inside = { ...objectEntry, id: 'object-1', serverId: 1, folderId: 'folder-8' };
    const elsewhere = { ...objectEntry, id: 'object-2', serverId: 2, folderId: 'folder-9' };

    await deleteArtworkObjectEntries([folder, inside, elsewhere]);

    expect(sdk.artworkObjectControllerRemove.mock.calls[0][0].body).toEqual({
      objectIds: [2],
      folderIds: [8],
    });
  });

  it('returns namespaced ids of the duplicated copies', async () => {
    sdk.artworkObjectControllerDuplicate.mockResolvedValue({
      data: { data: { folders: [{ id: 11 }], objects: [{ id: 12 }] } },
    });

    await expect(duplicateArtworkObjectEntries([objectEntry, folderEntry])).resolves.toEqual([
      'folder-11',
      'object-12',
    ]);
  });
});
