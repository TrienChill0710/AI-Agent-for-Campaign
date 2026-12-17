'use client';

import { useCallback } from 'react';
import toast from '@/components/system/Toast/Toast';
import { OBJECT_TOAST } from '@/constants/artworkObject.constants';
import { useInvalidateArtworkObjects } from '@/hooks/artwork/useArtworkObjectLibrary';
import { useSingleFlight } from '@/hooks/useSingleFlight';
import { removeArtworkObjectsFromFolder } from '@/lib/artwork/artworkObjectFolderBrowseApi';
import type { ArtworkLibraryEntry, ArtworkObjectFolder } from '@/stores/artwork/objectStore';

interface UseManageObjectRemoveFromFolderParams {
  /** The open folder; the action only exists inside one. */
  folder: ArtworkObjectFolder | null;
  findEntries: (ids: readonly string[]) => ArtworkLibraryEntry[];
  closeMenu: () => void;
}

/** "Remove from folder" card action of the Manage Object modal, as in the artwork listing's folder view. */
export function useManageObjectRemoveFromFolder({
  folder,
  findEntries,
  closeMenu,
}: UseManageObjectRemoveFromFolderParams) {
  const invalidateObjects = useInvalidateArtworkObjects();

  const removeFromFolder = useCallback(
    async (id: string) => {
      closeMenu();
      const [entry] = findEntries([id]);
      if (!folder || entry?.kind !== 'object') return;
      try {
        const { failedCount } = await removeArtworkObjectsFromFolder(
          [entry.serverId],
          folder.serverId,
        );
        if (failedCount > 0) toast.danger(OBJECT_TOAST.removeFromFolderFailed);
        else toast.success(OBJECT_TOAST.removeFromFolderSuccess);
      } catch (error) {
        console.error('Failed to remove object from folder:', error);
        toast.danger(OBJECT_TOAST.removeFromFolderFailed);
      } finally {
        // The object leaves this folder for the root, and the folder count drops.
        await invalidateObjects();
      }
    },
    [folder, findEntries, closeMenu, invalidateObjects],
  );
  // A fast double click must not send the request twice.
  return useSingleFlight(removeFromFolder, undefined);
}
