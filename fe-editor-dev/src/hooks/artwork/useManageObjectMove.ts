'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import toast from '@/components/system/Toast/Toast';
import { OBJECT_TOAST } from '@/constants/artworkObject.constants';
import {
  FOLDER_LIST_SCOPES,
  useArtworkObjectFolderOptions,
  useInvalidateArtworkObjects,
} from '@/hooks/artwork/useArtworkObjectLibrary';
import { useSingleFlight } from '@/hooks/useSingleFlight';
import {
  createArtworkObjectFolder,
  moveArtworkObjectsToFolder,
} from '@/lib/artwork/artworkObjectLibraryApi';
import type { ArtworkObjectItem } from '@/stores/artwork/objectStore';
import { nextFolderName } from '@/stores/artwork/objectStore.utils';
import type { MovePanelMode } from '@/types/artwork.types';

export type ManageObjectMoveState = {
  ids: string[];
  mode: MovePanelMode;
  anchorId?: string;
};

interface UseManageObjectMoveParams {
  /** Objects loaded in the grid; the ones being moved are always among them. */
  objects: ArtworkObjectItem[];
  selectedIds: Set<string>;
  clearSelection: () => void;
  closeMenu: () => void;
}

/** Move-to-folder popover state shared by the anchored (single card) and floating (multi-select) panels. */
export function useManageObjectMove({
  objects,
  selectedIds,
  clearSelection,
  closeMenu,
}: UseManageObjectMoveParams) {
  const invalidateObjects = useInvalidateArtworkObjects();

  const [moveState, setMoveState] = useState<ManageObjectMoveState | null>(null);
  const [moveFolderId, setMoveFolderId] = useState<string | null>(null);
  // The picker offers every folder, not just the ones loaded in the grid.
  const folders = useArtworkObjectFolderOptions(moveState !== null);
  const objectCounts = useMemo(
    () => Object.fromEntries(folders.map((folder) => [folder.id, folder.objectCount])),
    [folders],
  );

  const closeMove = useCallback(() => {
    setMoveState(null);
    setMoveFolderId(null);
  }, []);

  const floatingObjectIds = useMemo(
    () => [...selectedIds].filter((id) => objects.some((object) => object.id === id)),
    [selectedIds, objects],
  );

  const moveTargetIds = moveState?.mode === 'floating' ? floatingObjectIds : (moveState?.ids ?? []);

  const openAnchoredMove = useCallback(
    (id: string) => {
      closeMenu();
      setMoveFolderId(null);
      setMoveState({ ids: [id], mode: 'anchored', anchorId: id });
    },
    [closeMenu],
  );

  const openFloatingMove = useCallback(() => {
    setMoveFolderId(null);
    setMoveState({ ids: floatingObjectIds, mode: 'floating' });
  }, [floatingObjectIds]);

  useEffect(() => {
    if (moveState?.mode === 'floating' && selectedIds.size === 0) closeMove();
  }, [moveState, selectedIds, closeMove]);

  const moveObjects = useCallback(async () => {
    if (!moveState || !moveFolderId || moveTargetIds.length === 0) return;
    const folder = folders.find((item) => item.id === moveFolderId);
    if (!folder) return;
    const objectIds = objects
      .filter((object) => moveTargetIds.includes(object.id))
      .map((object) => object.serverId);
    try {
      const { failedCount } = await moveArtworkObjectsToFolder(objectIds, folder.serverId);
      const wasFloating = moveState.mode === 'floating';
      closeMove();
      if (wasFloating) clearSelection();
      if (failedCount > 0) toast.danger(OBJECT_TOAST.moveFailed);
      else toast.success(OBJECT_TOAST.moveSuccessTitle, OBJECT_TOAST.moveSuccessBody);
    } catch (error) {
      console.error('Failed to move objects:', error);
      toast.danger(OBJECT_TOAST.moveFailed);
    } finally {
      // Moved objects leave the root/folder they were listed in, and folder counts change.
      await invalidateObjects();
    }
  }, [
    moveState,
    moveFolderId,
    moveTargetIds,
    folders,
    objects,
    closeMove,
    clearSelection,
    invalidateObjects,
  ]);
  // A fast double click in the same tick must not send the move twice.
  const submitMove = useSingleFlight(moveObjects, undefined);

  const moveFolderOptions = useMemo(() => {
    if (!moveState) return folders;
    const moving = objects.filter((object) => moveTargetIds.includes(object.id));
    const shared = moving[0]?.folderId;
    const allShareSame =
      moving.length > 0 && shared != null && moving.every((object) => object.folderId === shared);
    return allShareSame ? folders.filter((folder) => folder.id !== shared) : folders;
  }, [moveState, moveTargetIds, objects, folders]);

  const createFolder = useCallback(async () => {
    const existingNames = new Set(folders.map((folder) => folder.name));
    try {
      const folder = await createArtworkObjectFolder(nextFolderName(existingNames));
      await invalidateObjects(FOLDER_LIST_SCOPES);
      setMoveFolderId(folder.id);
    } catch (error) {
      console.error('Failed to create object folder:', error);
      toast.danger(OBJECT_TOAST.createFolderFailed);
    }
  }, [folders, invalidateObjects]);
  const createAndSelectFolder = useSingleFlight(createFolder, undefined);

  return {
    moveState,
    moveFolderId,
    moveTargetIds,
    moveFolderOptions,
    objectCounts,
    setMoveFolderId,
    openAnchoredMove,
    openFloatingMove,
    closeMove,
    submitMove,
    createAndSelectFolder,
  };
}
