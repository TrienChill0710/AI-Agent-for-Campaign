'use client';

import { useCallback, useEffect, useMemo, useState, type RefObject } from 'react';
import toast from '@/components/system/Toast/Toast';
import { OBJECT_TOAST } from '@/constants/artworkObject.constants';
import {
  FOLDER_LIST_SCOPES,
  OBJECT_LIST_SCOPES,
  useInvalidateArtworkObjects,
} from '@/hooks/artwork/useArtworkObjectLibrary';
import { useDuplicateHighlight } from '@/hooks/artwork/useDuplicateHighlight';
import { useManageObjectMove } from '@/hooks/artwork/useManageObjectMove';
import { useManageObjectDelete } from '@/hooks/artwork/useManageObjectDelete';
import { useManageObjectRemoveFromFolder } from '@/hooks/artwork/useManageObjectRemoveFromFolder';
import {
  duplicateArtworkObjectEntries,
  renameArtworkObjectEntry,
} from '@/lib/artwork/artworkObjectLibraryApi';
import type {
  ArtworkLibraryEntry,
  ArtworkObjectFolder,
  ArtworkObjectItem,
} from '@/stores/artwork/objectStore';

export type { ManageObjectMoveState } from '@/hooks/artwork/useManageObjectMove';

interface UseManageObjectActionsParams {
  /** Entries loaded so far in the grid; every action targets one of these. */
  entries: ArtworkLibraryEntry[];
  isOpen: boolean;
  /** The open folder (null at the root); switching level resets the card state. */
  folder?: ArtworkObjectFolder | null;
  gridContainerRef: RefObject<HTMLElement | null>;
}

export function useManageObjectActions({
  entries,
  isOpen,
  folder = null,
  gridContainerRef,
}: UseManageObjectActionsParams) {
  const objects = useMemo(
    () => entries.filter((entry): entry is ArtworkObjectItem => entry.kind === 'object'),
    [entries],
  );
  const folders = useMemo(
    () => entries.filter((entry): entry is ArtworkObjectFolder => entry.kind === 'folder'),
    [entries],
  );
  const invalidateObjects = useInvalidateArtworkObjects();
  const { highlightItems } = useDuplicateHighlight(gridContainerRef);

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);

  const clearSelection = useCallback(() => setSelectedIds(new Set()), []);
  const closeMenu = useCallback(() => setOpenMenuId(null), []);

  const {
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
  } = useManageObjectMove({ objects, selectedIds, clearSelection, closeMenu });

  const resetState = useCallback(() => {
    setSelectedIds(new Set());
    setOpenMenuId(null);
    setRenamingId(null);
    closeMove();
  }, [closeMove]);

  // Closing the modal or switching between the root and a folder drops the
  // selection, open menu, rename and move panel of the cards left behind.
  // biome-ignore lint/correctness/useExhaustiveDependencies: the open folder is the trigger, not read.
  useEffect(() => {
    resetState();
  }, [isOpen, folder?.id, resetState]);

  // The grid holds only loaded, filtered pages: drop selected ids that are no
  // longer in it (search/sort/filter change, reload) so the selection count
  // and bulk actions always match what is on screen.
  useEffect(() => {
    setSelectedIds((prev) => {
      if (prev.size === 0) return prev;
      const loadedIds = new Set(entries.map((entry) => entry.id));
      const kept = [...prev].filter((id) => loadedIds.has(id));
      return kept.length === prev.size ? prev : new Set(kept);
    });
  }, [entries]);

  const findEntries = useCallback(
    (ids: readonly string[]): ArtworkLibraryEntry[] => {
      const idSet = new Set(ids);
      return entries.filter((entry) => idSet.has(entry.id));
    },
    [entries],
  );

  const toggleSelect = useCallback((id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const startRename = useCallback(
    (id: string) => {
      const [entry] = findEntries([id]);
      if (!entry) return;
      setOpenMenuId(null);
      setRenamingId(id);
    },
    [findEntries],
  );

  /** `CardRenameField` hands over a trimmed, non-empty name, and only when it changed. */
  const renameEntry = useCallback(
    async (id: string, name: string) => {
      const [entry] = findEntries([id]);
      setRenamingId(null);
      if (!entry || entry.name === name) return;
      try {
        await renameArtworkObjectEntry(entry, name);
        await invalidateObjects(entry.kind === 'folder' ? FOLDER_LIST_SCOPES : OBJECT_LIST_SCOPES);
      } catch (error) {
        console.error('Failed to rename object entry:', error);
        toast.danger(OBJECT_TOAST.renameFailed);
      }
    },
    [findEntries, invalidateObjects],
  );

  const cancelRename = useCallback(() => setRenamingId(null), []);

  const runDuplicate = useCallback(
    async (ids: string[]) => {
      setOpenMenuId(null);
      const entries = findEntries(ids);
      if (entries.length === 0) return;
      try {
        const createdIds = await duplicateArtworkObjectEntries(entries);
        // Copies change every list: new objects, new folders, and folder counts
        // (a copied object stays in its folder) shown by the move picker.
        await invalidateObjects();
        highlightItems(createdIds);
      } catch (error) {
        console.error('Failed to duplicate object entries:', error);
        toast.danger(OBJECT_TOAST.duplicateFailed);
      }
    },
    [findEntries, invalidateObjects, highlightItems],
  );

  const requestDelete = useManageObjectDelete({
    folders,
    findEntries,
    closeMenu,
    clearSelection,
  });

  const removeFromFolder = useManageObjectRemoveFromFolder({ folder, findEntries, closeMenu });

  return {
    objectCounts,
    selectedIds,
    openMenuId,
    renamingId,
    moveState,
    moveFolderId,
    moveTargetIds,
    moveFolderOptions,
    setOpenMenuId,
    setMoveFolderId,
    toggleSelect,
    clearSelection,
    startRename,
    renameEntry,
    cancelRename,
    runDuplicate,
    openAnchoredMove,
    openFloatingMove,
    closeMove,
    submitMove,
    createAndSelectFolder,
    requestDelete,
    removeFromFolder,
  };
}
