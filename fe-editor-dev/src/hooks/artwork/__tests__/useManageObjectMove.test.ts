import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ArtworkObjectFolder, ArtworkObjectItem } from '@/stores/artwork/objectStore';

const mocks = vi.hoisted(() => ({ move: vi.fn(), createFolder: vi.fn() }));

vi.mock('@/lib/artwork/artworkObjectLibraryApi', () => ({
  moveArtworkObjectsToFolder: mocks.move,
  createArtworkObjectFolder: mocks.createFolder,
}));
vi.mock('@/hooks/artwork/useArtworkObjectLibrary', () => ({
  FOLDER_LIST_SCOPES: ['manage', 'folder-options'],
  useArtworkObjectFolderOptions: () => folderOptions,
  useInvalidateArtworkObjects: () => async () => {},
}));
vi.mock('@/components/system/Toast/Toast', () => ({
  default: { danger: vi.fn(), success: vi.fn(), warn: vi.fn() },
}));

import { useManageObjectMove } from '@/hooks/artwork/useManageObjectMove';

const object = { id: 'object-1', serverId: 1, kind: 'object', folderId: null } as ArtworkObjectItem;
const folder = {
  id: 'folder-2',
  serverId: 2,
  kind: 'folder',
  name: 'New Folder',
} as ArtworkObjectFolder;
const folderOptions = [folder];

function renderMove() {
  return renderHook(() =>
    useManageObjectMove({
      objects: [object],
      selectedIds: new Set(),
      clearSelection: vi.fn(),
      closeMenu: vi.fn(),
    }),
  );
}

beforeEach(() => {
  mocks.move.mockReset();
  mocks.createFolder.mockReset();
});

describe('useManageObjectMove', () => {
  it('sends one move request for a double submit, with server ids', async () => {
    mocks.move.mockResolvedValue({ successCount: 1, failedCount: 0 });
    const { result } = renderMove();
    act(() => result.current.openAnchoredMove('object-1'));
    act(() => result.current.setMoveFolderId('folder-2'));

    const submit = result.current.submitMove;
    await act(async () => {
      await Promise.all([submit(), submit()]);
    });

    expect(mocks.move).toHaveBeenCalledTimes(1);
    expect(mocks.move).toHaveBeenCalledWith([1], 2);
  });

  it('creates one folder for a double click and names it after existing folders', async () => {
    mocks.createFolder.mockResolvedValue({ ...folder, id: 'folder-3', serverId: 3 });
    const { result } = renderMove();

    const create = result.current.createAndSelectFolder;
    await act(async () => {
      await Promise.all([create(), create()]);
    });

    expect(mocks.createFolder).toHaveBeenCalledTimes(1);
    expect(mocks.createFolder).toHaveBeenCalledWith('New Folder (1)');
    expect(result.current.moveFolderId).toBe('folder-3');
  });
});
