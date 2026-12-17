import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useArtworkCollectionState } from '@/hooks/artwork/listing/useArtworkCollectionState';
import { getArtworkItemKey } from '@/types/artwork.types';
import {
  type ArtworkApiMocks,
  aFolder,
  aProject,
  listPage,
  resetArtworkApi,
} from '@/views/artwork/__tests__/fakeArtworkApi';

const artworkApi: ArtworkApiMocks = vi.hoisted(() => ({
  findAll: vi.fn(),
  findAllInFolder: vi.fn(),
  update: vi.fn(),
  updateFolder: vi.fn(),
  createFolder: vi.fn(),
  moveToFolder: vi.fn(),
  removeFromFolder: vi.fn(),
  duplicate: vi.fn(),
  duplicateMany: vi.fn(),
  removeFolders: vi.fn(),
  removeMany: vi.fn(),
}));

vi.mock('@/lib/api/sdk.gen', () => ({
  ArtWork: {
    artworkControllerFindAll: (...args: unknown[]) => artworkApi.findAll(...args),
    artworkControllerFindAllInFolder: (...args: unknown[]) => artworkApi.findAllInFolder(...args),
    artworkControllerUpdate: (...args: unknown[]) => artworkApi.update(...args),
    artworkControllerUpdateFolder: (...args: unknown[]) => artworkApi.updateFolder(...args),
    artworkControllerCreateFolder: (...args: unknown[]) => artworkApi.createFolder(...args),
    artworkControllerMoveToFolder: (...args: unknown[]) => artworkApi.moveToFolder(...args),
    artworkControllerRemoveFromFolder: (...args: unknown[]) => artworkApi.removeFromFolder(...args),
    artworkControllerDuplicate: (...args: unknown[]) => artworkApi.duplicate(...args),
    artworkControllerDuplicateMany: (...args: unknown[]) => artworkApi.duplicateMany(...args),
    artworkControllerRemoveFolders: (...args: unknown[]) => artworkApi.removeFolders(...args),
    artworkControllerRemoveMany: (...args: unknown[]) => artworkApi.removeMany(...args),
  },
}));

vi.mock('@/components/system/Toast/Toast', () => ({
  default: { success: vi.fn(), danger: vi.fn(), warn: vi.fn() },
}));

beforeEach(() => {
  resetArtworkApi(artworkApi);
  artworkApi.findAll.mockResolvedValue(
    listPage([aProject(1, 'Poster A'), aFolder(2, 'Campaigns', 0)]),
  );
  artworkApi.removeFolders.mockResolvedValue({ data: {} });
  artworkApi.removeMany.mockResolvedValue({ data: {} });
});

function wrapper({ children }: { children: ReactNode }) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}

describe('useArtworkCollectionState — deleteManyItems', () => {
  it('removes folders before artworks when a bulk delete mixes both kinds', async () => {
    // The real UI never lets a bulk selection mix folders and projects
    // (folders get no checkbox — see ArtworkCard.tsx), so this call order is
    // pinned directly against the hook instead.
    const { result } = renderHook(
      () =>
        useArtworkCollectionState({
          submittedSearchText: '',
          sortBy: 'none',
          filterBy: 'all',
        }),
      { wrapper },
    );

    await waitFor(() => expect(result.current.allItems).toHaveLength(2));

    const callOrder: string[] = [];
    artworkApi.removeFolders.mockImplementation(async () => {
      callOrder.push('removeFolders');
      return { data: {} };
    });
    artworkApi.removeMany.mockImplementation(async () => {
      callOrder.push('removeMany');
      return { data: {} };
    });

    await result.current.deleteManyItems([
      getArtworkItemKey({ id: 1, type: 'ARTWORK' }),
      getArtworkItemKey({ id: 2, type: 'FOLDER' }),
    ]);

    expect(artworkApi.removeFolders).toHaveBeenCalledWith(
      expect.objectContaining({ body: { ids: [2] } }),
    );
    expect(artworkApi.removeMany).toHaveBeenCalledWith(
      expect.objectContaining({ body: { ids: [1] } }),
    );
    expect(callOrder).toEqual(['removeFolders', 'removeMany']);
  });
});

describe('useArtworkCollectionState — item keys', () => {
  it('tells a folder and a project with the same id apart when renaming', async () => {
    artworkApi.findAll.mockResolvedValue(
      listPage([aProject(7, 'Poster A'), aFolder(7, 'Campaigns', 0)]),
    );
    artworkApi.updateFolder.mockResolvedValue({ data: {} });
    artworkApi.update.mockResolvedValue({ data: {} });

    const { result } = renderHook(
      () =>
        useArtworkCollectionState({
          submittedSearchText: '',
          sortBy: 'none',
          filterBy: 'all',
        }),
      { wrapper },
    );

    await waitFor(() => expect(result.current.allItems).toHaveLength(2));

    await result.current.renameItem(getArtworkItemKey({ id: 7, type: 'FOLDER' }), 'Renamed');

    expect(artworkApi.updateFolder).toHaveBeenCalledWith(
      expect.objectContaining({ path: { id: 7 }, body: { name: 'Renamed' } }),
    );
    expect(artworkApi.update).not.toHaveBeenCalled();
  });

  it('leaves the folder being browsed out of the move targets', async () => {
    artworkApi.findAll.mockResolvedValue(
      listPage([aFolder(2, 'Campaigns', 0), aFolder(3, 'Archive', 0)]),
    );
    artworkApi.findAllInFolder.mockResolvedValue(listPage([]));

    const { result } = renderHook(
      () =>
        useArtworkCollectionState({
          folderId: '2',
          submittedSearchText: '',
          sortBy: 'none',
          filterBy: 'all',
        }),
      { wrapper },
    );

    await waitFor(() => expect(result.current.moveFolderOptions).toHaveLength(1));

    expect(result.current.moveFolderOptions[0].name).toBe('Archive');
    expect(result.current.currentFolder?.name).toBe('Campaigns');
  });
});
