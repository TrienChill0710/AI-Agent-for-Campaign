import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ArtworkObjectItem } from '@/stores/artwork/objectStore';

const { renameEntry } = vi.hoisted(() => ({ renameEntry: vi.fn() }));

const object: ArtworkObjectItem = {
  id: 'object-1',
  serverId: 1,
  kind: 'object',
  name: 'Logo',
  thumbnailSeed: 'Logo',
  folderId: null,
  createdAt: 1,
  lastViewedAt: 1,
};

vi.mock('@/hooks/artwork/useArtworkObjectLibrary', () => ({
  OBJECT_LIST_SCOPES: ['panel', 'manage'],
  FOLDER_LIST_SCOPES: ['manage', 'folder-options'],
  useArtworkObjectFolderOptions: () => [],
  useInvalidateArtworkObjects: () => async () => {},
}));
vi.mock('@/lib/artwork/artworkObjectLibraryApi', () => ({
  renameArtworkObjectEntry: renameEntry,
  duplicateArtworkObjectEntries: vi.fn(),
  deleteArtworkObjectEntries: vi.fn(),
  moveArtworkObjectsToFolder: vi.fn(),
  createArtworkObjectFolder: vi.fn(),
}));
vi.mock('@/components/system/Toast/Toast', () => ({
  default: { danger: vi.fn(), success: vi.fn() },
}));

import { useManageObjectActions } from '@/hooks/artwork/useManageObjectActions';

const entries = [object];

function renderActions() {
  return renderHook(() =>
    useManageObjectActions({ entries, isOpen: true, gridContainerRef: { current: null } }),
  );
}

beforeEach(() => {
  renameEntry.mockReset();
  renameEntry.mockResolvedValue(undefined);
});

describe('useManageObjectActions rename', () => {
  it('skips the API when the name is unchanged, and renames otherwise', async () => {
    const { result } = renderActions();

    act(() => result.current.startRename('object-1'));
    expect(result.current.renamingId).toBe('object-1');
    await act(() => result.current.renameEntry('object-1', object.name));
    expect(renameEntry).not.toHaveBeenCalled();
    expect(result.current.renamingId).toBeNull();

    act(() => result.current.startRename('object-1'));
    await act(() => result.current.renameEntry('object-1', 'Logo v2'));

    expect(renameEntry).toHaveBeenCalledTimes(1);
    expect(renameEntry).toHaveBeenCalledWith(object, 'Logo v2');
    expect(result.current.renamingId).toBeNull();
  });

  it('closes the field on cancel without calling the API', () => {
    const { result } = renderActions();
    act(() => result.current.startRename('object-1'));
    act(() => result.current.cancelRename());

    expect(result.current.renamingId).toBeNull();
    expect(renameEntry).not.toHaveBeenCalled();
  });
});

describe('useManageObjectActions selection', () => {
  it('drops selected ids that are no longer loaded (e.g. after a search)', () => {
    const other = { ...object, id: 'object-2', serverId: 2 };
    const { result, rerender } = renderHook(
      ({ loaded }) =>
        useManageObjectActions({
          entries: loaded,
          isOpen: true,
          gridContainerRef: { current: null },
        }),
      { initialProps: { loaded: [object, other] } },
    );

    act(() => result.current.toggleSelect('object-1'));
    act(() => result.current.toggleSelect('object-2'));
    expect(result.current.selectedIds.size).toBe(2);

    rerender({ loaded: [other] });

    expect([...result.current.selectedIds]).toEqual(['object-2']);
  });
});
