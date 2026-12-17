import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import DeleteModal from '@/components/modal/DeleteModal';
import { useModalStore } from '@/stores/modalStore';
import { useArtworkItemActions } from '@/hooks/artwork/listing/useArtworkItemActions';
import type { ArtworkItem } from '@/types/artwork.types';

vi.mock('@/components/system/Toast/Toast', () => ({
  default: { success: vi.fn(), danger: vi.fn(), warn: vi.fn() },
}));

function aProject(id: number, name: string): ArtworkItem {
  return {
    id,
    shopId: 1,
    type: 'ARTWORK',
    name,
    thumbnail: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-02T00:00:00.000Z',
  };
}

function aFolder(id: number, name: string): ArtworkItem {
  return {
    id,
    shopId: 1,
    type: 'FOLDER',
    name,
    thumbnail: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-02T00:00:00.000Z',
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  useModalStore.setState((s) => ({ deleteModal: { ...s.deleteModal, isOpen: false } }));
});

describe('useArtworkItemActions — delete', () => {
  it('opens the project-copy dialog for a single project and closes it on confirm', async () => {
    const onDeleteSingleItem = vi.fn().mockResolvedValue(undefined);
    const { result } = renderHook(() =>
      useArtworkItemActions({
        allItems: [aProject(1, 'Poster A')],
        onDeleteSingleItem,
        onDeleteManyItems: vi.fn(),
        onMoveItemsToFolder: vi.fn(),
        onRemoveItemFromFolder: vi.fn(),
        onDuplicateItem: vi.fn(),
        onDuplicateItems: vi.fn(),
      }),
    );
    render(<DeleteModal />);

    act(() => result.current.openDeleteDialog(['ARTWORK:1']));
    expect(screen.getByText('Delete this project?')).toBeInTheDocument();
    expect(
      screen.getByText(
        'Once deleted, this project will be permanently removed. This action cannot be undone.',
      ),
    ).toBeInTheDocument();

    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Delete' }));

    await waitFor(() => expect(onDeleteSingleItem).toHaveBeenCalledWith('ARTWORK:1'));
    expect(screen.queryByText('Delete this project?')).not.toBeInTheDocument();
    const toast = (await import('@/components/system/Toast/Toast')).default;
    expect(toast.success).toHaveBeenCalledWith('Item deleted');
  });

  it('opens the folder-copy dialog for a single folder', () => {
    const { result } = renderHook(() =>
      useArtworkItemActions({
        allItems: [aFolder(2, 'Campaigns')],
        onDeleteSingleItem: vi.fn(),
        onDeleteManyItems: vi.fn(),
        onMoveItemsToFolder: vi.fn(),
        onRemoveItemFromFolder: vi.fn(),
        onDuplicateItem: vi.fn(),
        onDuplicateItems: vi.fn(),
      }),
    );
    render(<DeleteModal />);

    act(() => result.current.openDeleteDialog(['FOLDER:2']));
    expect(screen.getByText('Delete this folder?')).toBeInTheDocument();
  });

  it('opens the multi-copy dialog and calls onDeleteManyItems for more than one id', async () => {
    const onDeleteManyItems = vi.fn().mockResolvedValue(undefined);
    const { result } = renderHook(() =>
      useArtworkItemActions({
        allItems: [aProject(1, 'Poster A'), aProject(2, 'Poster B')],
        onDeleteSingleItem: vi.fn(),
        onDeleteManyItems,
        onMoveItemsToFolder: vi.fn(),
        onRemoveItemFromFolder: vi.fn(),
        onDuplicateItem: vi.fn(),
        onDuplicateItems: vi.fn(),
      }),
    );
    render(<DeleteModal />);

    act(() => result.current.openDeleteDialog(['ARTWORK:1', 'ARTWORK:2']));
    expect(screen.getByText('Delete selected artworks?')).toBeInTheDocument();

    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Delete' }));

    await waitFor(() => expect(onDeleteManyItems).toHaveBeenCalledWith(['ARTWORK:1', 'ARTWORK:2']));
    const toast = (await import('@/components/system/Toast/Toast')).default;
    expect(toast.success).toHaveBeenCalledWith('Items deleted');
  });

  it('closes the dialog and warns instead of the success toast on a 404', async () => {
    const onDeleteSingleItem = vi.fn().mockRejectedValue({ statusCode: 404 });
    const { result } = renderHook(() =>
      useArtworkItemActions({
        allItems: [aProject(1, 'Poster A')],
        onDeleteSingleItem,
        onDeleteManyItems: vi.fn(),
        onMoveItemsToFolder: vi.fn(),
        onRemoveItemFromFolder: vi.fn(),
        onDuplicateItem: vi.fn(),
        onDuplicateItems: vi.fn(),
      }),
    );
    render(<DeleteModal />);

    act(() => result.current.openDeleteDialog(['ARTWORK:1']));
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Delete' }));

    const toast = (await import('@/components/system/Toast/Toast')).default;
    await waitFor(() => {
      expect(toast.warn).toHaveBeenCalledWith('This item has been deleted by another user.');
    });
    expect(toast.success).not.toHaveBeenCalled();
    expect(screen.queryByText('Delete this project?')).not.toBeInTheDocument();
  });
});

describe('useArtworkItemActions — move', () => {
  it('resolves true and toasts on a successful move', async () => {
    const onMoveItemsToFolder = vi.fn().mockResolvedValue(undefined);
    const { result } = renderHook(() =>
      useArtworkItemActions({
        allItems: [],
        onDeleteSingleItem: vi.fn(),
        onDeleteManyItems: vi.fn(),
        onMoveItemsToFolder,
        onRemoveItemFromFolder: vi.fn(),
        onDuplicateItem: vi.fn(),
        onDuplicateItems: vi.fn(),
      }),
    );

    const resolved = await result.current.move(['1'], '2');

    expect(resolved).toBe(true);
    expect(onMoveItemsToFolder).toHaveBeenCalledWith(['1'], '2');
    const toast = (await import('@/components/system/Toast/Toast')).default;
    expect(toast.success).toHaveBeenCalledWith('Move successful', 'Your project has been moved.');
  });

  it('resolves false without throwing when the move fails', async () => {
    const onMoveItemsToFolder = vi.fn().mockRejectedValue({ statusCode: 404 });
    const { result } = renderHook(() =>
      useArtworkItemActions({
        allItems: [],
        onDeleteSingleItem: vi.fn(),
        onDeleteManyItems: vi.fn(),
        onMoveItemsToFolder,
        onRemoveItemFromFolder: vi.fn(),
        onDuplicateItem: vi.fn(),
        onDuplicateItems: vi.fn(),
      }),
    );

    const resolved = await result.current.move(['1'], '2');

    expect(resolved).toBe(false);
    const toast = (await import('@/components/system/Toast/Toast')).default;
    expect(toast.success).not.toHaveBeenCalled();
  });
});

describe('useArtworkItemActions — duplicate and remove from folder', () => {
  it('duplicates a single item and calls onDuplicated with the new keys', async () => {
    const onDuplicated = vi.fn();
    const { result } = renderHook(() =>
      useArtworkItemActions({
        allItems: [],
        onDeleteSingleItem: vi.fn(),
        onDeleteManyItems: vi.fn(),
        onMoveItemsToFolder: vi.fn(),
        onRemoveItemFromFolder: vi.fn(),
        onDuplicateItem: vi.fn().mockResolvedValue(['3']),
        onDuplicateItems: vi.fn(),
        onDuplicated,
      }),
    );

    await result.current.duplicate('1');

    expect(onDuplicated).toHaveBeenCalledWith(['3']);
    const toast = (await import('@/components/system/Toast/Toast')).default;
    expect(toast.success).toHaveBeenCalledWith('Item duplicated');
  });

  it('removes an item from the current folder', async () => {
    const onRemoveItemFromFolder = vi.fn().mockResolvedValue(undefined);
    const { result } = renderHook(() =>
      useArtworkItemActions({
        folderId: '2',
        allItems: [],
        onDeleteSingleItem: vi.fn(),
        onDeleteManyItems: vi.fn(),
        onMoveItemsToFolder: vi.fn(),
        onRemoveItemFromFolder,
        onDuplicateItem: vi.fn(),
        onDuplicateItems: vi.fn(),
      }),
    );

    await result.current.removeFromFolder('10');

    expect(onRemoveItemFromFolder).toHaveBeenCalledWith('10');
    const toast = (await import('@/components/system/Toast/Toast')).default;
    expect(toast.success).toHaveBeenCalledWith('Removed from folder');
  });

  it('does nothing when there is no current folder', async () => {
    const onRemoveItemFromFolder = vi.fn();
    const { result } = renderHook(() =>
      useArtworkItemActions({
        allItems: [],
        onDeleteSingleItem: vi.fn(),
        onDeleteManyItems: vi.fn(),
        onMoveItemsToFolder: vi.fn(),
        onRemoveItemFromFolder,
        onDuplicateItem: vi.fn(),
        onDuplicateItems: vi.fn(),
      }),
    );

    await result.current.removeFromFolder('10');

    expect(onRemoveItemFromFolder).not.toHaveBeenCalled();
  });
});
