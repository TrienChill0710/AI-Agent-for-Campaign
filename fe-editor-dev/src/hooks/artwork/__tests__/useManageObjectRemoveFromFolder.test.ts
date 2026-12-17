import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type {
  ArtworkLibraryEntry,
  ArtworkObjectFolder,
  ArtworkObjectItem,
} from '@/stores/artwork/objectStore';

const mocks = vi.hoisted(() => ({
  remove: vi.fn(),
  invalidate: vi.fn(async () => {}),
  toastSuccess: vi.fn(),
  toastDanger: vi.fn(),
}));

vi.mock('@/lib/artwork/artworkObjectFolderBrowseApi', () => ({
  removeArtworkObjectsFromFolder: mocks.remove,
}));
vi.mock('@/hooks/artwork/useArtworkObjectLibrary', () => ({
  useInvalidateArtworkObjects: () => mocks.invalidate,
}));
vi.mock('@/components/system/Toast/Toast', () => ({
  default: { danger: mocks.toastDanger, success: mocks.toastSuccess, warn: vi.fn() },
}));

import { OBJECT_TOAST } from '@/constants/artworkObject.constants';
import { useManageObjectRemoveFromFolder } from '@/hooks/artwork/useManageObjectRemoveFromFolder';

const folder = {
  id: 'folder-9',
  serverId: 9,
  kind: 'folder',
  name: 'Logos',
} as ArtworkObjectFolder;
const object = {
  id: 'object-4',
  serverId: 4,
  kind: 'object',
  folderId: 'folder-9',
} as ArtworkObjectItem;
const entries: ArtworkLibraryEntry[] = [object];

function renderRemove(open: ArtworkObjectFolder | null = folder) {
  const closeMenu = vi.fn();
  const findEntries = (ids: readonly string[]) => entries.filter((entry) => ids.includes(entry.id));
  const { result } = renderHook(() =>
    useManageObjectRemoveFromFolder({ folder: open, findEntries, closeMenu }),
  );
  return { remove: result.current, closeMenu };
}

beforeEach(() => {
  for (const fn of Object.values(mocks)) fn.mockClear();
  mocks.remove.mockReset();
});

describe('useManageObjectRemoveFromFolder', () => {
  it('removes the object from the open folder, toasts and refreshes every list', async () => {
    mocks.remove.mockResolvedValue({ successCount: 1, failedCount: 0 });
    const { remove, closeMenu } = renderRemove();

    await act(() => remove('object-4'));

    expect(closeMenu).toHaveBeenCalled();
    expect(mocks.remove).toHaveBeenCalledWith([4], 9);
    expect(mocks.toastSuccess).toHaveBeenCalledWith(OBJECT_TOAST.removeFromFolderSuccess);
    expect(mocks.invalidate).toHaveBeenCalledWith();
  });

  it('toasts a failure when the server could not move the object', async () => {
    mocks.remove.mockResolvedValue({ successCount: 0, failedCount: 1 });
    const { remove } = renderRemove();

    await act(() => remove('object-4'));

    expect(mocks.toastDanger).toHaveBeenCalledWith(OBJECT_TOAST.removeFromFolderFailed);
    expect(mocks.toastSuccess).not.toHaveBeenCalled();
    expect(mocks.invalidate).toHaveBeenCalled();
  });

  it('toasts the failure and still refreshes the lists', async () => {
    mocks.remove.mockRejectedValue(new Error('network'));
    const { remove } = renderRemove();

    await act(() => remove('object-4'));

    expect(mocks.toastDanger).toHaveBeenCalledWith(OBJECT_TOAST.removeFromFolderFailed);
    expect(mocks.toastSuccess).not.toHaveBeenCalled();
    expect(mocks.invalidate).toHaveBeenCalled();
  });

  it('does nothing at the root', async () => {
    const { remove } = renderRemove(null);

    await act(() => remove('object-4'));

    expect(mocks.remove).not.toHaveBeenCalled();
  });
});
