'use client';

import { useCallback } from 'react';
import toast from '@/components/system/Toast/Toast';
import { permanentDeleteCopy, useConfirmDelete } from '@/hooks/assets/useConfirmDelete';
import type { ArtworkItem } from '@/types/artwork.types';
import { getArtworkItemKey, isArtworkFolderItem } from '@/types/artwork.types';
import { isNotFoundError } from '@/utils/error.util';

interface UseArtworkItemActionsParams {
  folderId?: string;
  allItems: ArtworkItem[];
  onDeleteSingleItem: (itemId: string) => Promise<void>;
  onDeleteManyItems: (itemIds: string[]) => Promise<void>;
  onMoveItemsToFolder: (itemIds: string[], folderId: string) => Promise<void>;
  onRemoveItemFromFolder: (itemId: string) => Promise<void>;
  onDuplicateItem: (itemId: string) => Promise<string[]>;
  onDuplicateItems: (itemIds: string[]) => Promise<string[]>;
  onDuplicated?: (itemKeys: string[]) => void;
}

/**
 * Owns every API-facing artwork listing action — delete confirm, rename
 * submit, duplicate, remove-from-folder and move — and their toasts. Split
 * out of the old useArtworkSelectionActions so the card/selection UI state
 * (which lives in the shared asset primitives instead, from task T7 on) is
 * no longer tangled with these.
 */
export function useArtworkItemActions({
  folderId,
  allItems,
  onDeleteSingleItem,
  onDeleteManyItems,
  onMoveItemsToFolder,
  onRemoveItemFromFolder,
  onDuplicateItem,
  onDuplicateItems,
  onDuplicated,
}: UseArtworkItemActionsParams) {
  const { confirm: confirmDelete, close: closeDeleteDialog } = useConfirmDelete();

  const deleteItems = useCallback(
    async (targetIds: string[], onDeleted?: (targetIds: string[]) => void) => {
      if (targetIds.length === 0) return;

      try {
        if (targetIds.length === 1) {
          await onDeleteSingleItem(targetIds[0]);
        } else {
          await onDeleteManyItems(targetIds);
        }
        closeDeleteDialog();
        toast.success(targetIds.length === 1 ? 'Item deleted' : 'Items deleted');
        onDeleted?.(targetIds);
      } catch (error) {
        if (isNotFoundError(error)) {
          // The item was already removed elsewhere; the list has been refreshed.
          closeDeleteDialog();
          toast.warn('This item has been deleted by another user.');
          onDeleted?.(targetIds);
          return;
        }
        // Query/mutation layer already exposes the server error toast. The
        // dialog stays open so the user can retry.
      }
    },
    [closeDeleteDialog, onDeleteManyItems, onDeleteSingleItem],
  );

  const openDeleteDialog = useCallback(
    (targetIds: string[], onDeleted?: (targetIds: string[]) => void) => {
      if (targetIds.length === 0) return;

      if (targetIds.length === 1) {
        const target = allItems.find((item) => getArtworkItemKey(item) === targetIds[0]);
        const targetLabel = target && isArtworkFolderItem(target) ? 'folder' : 'project';
        confirmDelete({
          title: `Delete this ${targetLabel}?`,
          description: permanentDeleteCopy(targetLabel),
          onConfirm: () => void deleteItems(targetIds, onDeleted),
        });
        return;
      }

      confirmDelete({
        title: 'Delete selected artworks?',
        description:
          'Once deleted, these artworks will be permanently removed. This action cannot be undone.',
        onConfirm: () => void deleteItems(targetIds, onDeleted),
      });
    },
    [allItems, confirmDelete, deleteItems],
  );

  const removeFromFolder = useCallback(
    async (itemId?: string) => {
      if (!folderId || !itemId) return;

      try {
        await onRemoveItemFromFolder(itemId);
        toast.success('Removed from folder');
      } catch {
        // Query/mutation layer already exposes the server error toast.
      }
    },
    [folderId, onRemoveItemFromFolder],
  );

  const duplicate = useCallback(
    async (itemId: string) => {
      try {
        const createdKeys = await onDuplicateItem(itemId);
        toast.success('Item duplicated');
        onDuplicated?.(createdKeys);
      } catch {
        // Query/mutation layer already exposes the server error toast.
      }
    },
    [onDuplicateItem, onDuplicated],
  );

  const duplicateMany = useCallback(
    async (itemIds: string[]) => {
      if (itemIds.length === 0) return;

      try {
        const createdKeys = await onDuplicateItems(itemIds);
        toast.success('Items duplicated');
        onDuplicated?.(createdKeys);
      } catch {
        // Query/mutation layer already exposes the server error toast.
      }
    },
    [onDuplicateItems, onDuplicated],
  );

  /** Resolves true once the move landed (and its toast fired), so a caller's move panel knows to close. */
  const move = useCallback(
    async (itemIds: string[], nextFolderId: string): Promise<boolean> => {
      try {
        await onMoveItemsToFolder(itemIds, nextFolderId);
        toast.success('Move successful', 'Your project has been moved.');
        return true;
      } catch {
        // Query/mutation layer already exposes the server error toast (and
        // onMoveItemsToFolder itself toasts "Destination folder no longer
        // exists." on a 404 before rethrowing).
        return false;
      }
    },
    [onMoveItemsToFolder],
  );

  return {
    openDeleteDialog,
    removeFromFolder,
    duplicate,
    duplicateMany,
    move,
  };
}
