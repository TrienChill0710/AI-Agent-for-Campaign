'use client';

import { useCallback } from 'react';
import toast from '@/components/system/Toast/Toast';
import { OBJECT_TOAST } from '@/constants/artworkObject.constants';
import { useInvalidateArtworkObjects } from '@/hooks/artwork/useArtworkObjectLibrary';
import { useDeleteModal } from '@/hooks/useModal.hook';
import { deleteArtworkObjectEntries } from '@/lib/artwork/artworkObjectLibraryApi';
import type { ArtworkLibraryEntry, ArtworkObjectFolder } from '@/stores/artwork/objectStore';
import { buildDeleteEntriesCopy } from '@/stores/artwork/objectStore.utils';

interface UseManageObjectDeleteParams {
  folders: ArtworkObjectFolder[];
  findEntries: (ids: readonly string[]) => ArtworkLibraryEntry[];
  closeMenu: () => void;
  clearSelection: () => void;
}

/** Confirm dialog + `DELETE /api/artwork-object/delete` for the Manage Object modal. */
export function useManageObjectDelete({
  folders,
  findEntries,
  closeMenu,
  clearSelection,
}: UseManageObjectDeleteParams) {
  const invalidateObjects = useInvalidateArtworkObjects();
  const {
    handleOpen: openDeleteModal,
    handleClose: closeDeleteModal,
    setLoading: setDeleteLoading,
  } = useDeleteModal();

  return useCallback(
    (ids: string[]) => {
      if (ids.length === 0) return;
      const { title, content } = buildDeleteEntriesCopy(ids, folders);
      closeMenu();
      openDeleteModal({
        title,
        content,
        handleDelete: async () => {
          setDeleteLoading(true);
          try {
            const { failedCount } = await deleteArtworkObjectEntries(findEntries(ids));
            clearSelection();
            if (failedCount > 0) toast.danger(OBJECT_TOAST.deleteFailed);
            else
              toast.success(
                ids.length > 1 ? OBJECT_TOAST.deleteManySuccess : OBJECT_TOAST.deleteSuccess,
              );
          } catch (error) {
            console.error('Failed to delete object entries:', error);
            toast.danger(OBJECT_TOAST.deleteFailed);
          } finally {
            setDeleteLoading(false);
            closeDeleteModal();
            await invalidateObjects();
          }
        },
      });
    },
    [
      folders,
      findEntries,
      closeMenu,
      openDeleteModal,
      closeDeleteModal,
      setDeleteLoading,
      clearSelection,
      invalidateObjects,
    ],
  );
}
