'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import toast from '@/components/system/Toast/Toast';
import { SETUP_OPTIONS } from '@/constants/artwork.constants';
import { routesConstant } from '@/constants/router.constant';
import { useAssetBulkSelection } from '@/hooks/assets/useAssetBulkSelection';
import { useArtworkItemActions } from '@/hooks/artwork/listing/useArtworkItemActions';
import type { ArtworkContextAction, ArtworkItem, FilterKey, SortKey } from '@/types/artwork.types';
import { getArtworkItemKey, isArtworkFolderItem } from '@/types/artwork.types';
import { useDuplicateHighlight } from '@/hooks/artwork/useDuplicateHighlight';
import { useSidebarStore } from '@/stores/sidebarStore';
import { useCreateArtworkFromScratch } from './useCreateArtworkFromScratch';
import { useImportCanva } from './useImportCanva';
import { useImportPsd } from './useImportPsd';
import { useArtworkCollectionState } from './useArtworkCollectionState';
import { useArtworkFilters } from './useArtworkFilters';
import { useArtworkRename } from './useArtworkRename';

interface UseArtworkViewStateParams {
  folderId?: string;
}

export function useArtworkViewState({ folderId }: UseArtworkViewStateParams) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<string>('projects');
  const [isImportPsdOpen, setIsImportPsdOpen] = useState(false);
  const [isImportCanvaOpen, setIsImportCanvaOpen] = useState(false);
  const [isCreateFolderOpen, setIsCreateFolderOpen] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [submittedSearchText, setSubmittedSearchText] = useState('');
  const [sortBy, setSortBy] = useState<SortKey>('none');
  const [filterBy, setFilterBy] = useState<FilterKey>('all');
  const importPsd = useImportPsd();
  const importCanva = useImportCanva({ isOpen: isImportCanvaOpen });
  const createArtwork = useCreateArtworkFromScratch({
    setupOptions: SETUP_OPTIONS,
  });

  const {
    allItems,
    currentFolder,
    topLevelItems,
    folderItems,
    moveFolderOptions,
    projectCountsByFolderId,
    getItemTitle,
    createFolder,
    renameItem,
    moveItemsToFolder,
    removeItemFromFolder,
    duplicateItem,
    duplicateItems,
    deleteManyItems,
    deleteSingleItem,
    isLoading,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    isError,
    folderNotFound,
  } = useArtworkCollectionState({
    folderId,
    submittedSearchText,
    sortBy,
    filterBy,
  });

  useEffect(() => {
    if (!folderNotFound) return;

    toast.warn('Folder no longer exists.');
    router.replace(routesConstant.artwork);
  }, [folderNotFound, router]);

  const setTopNavigationVisible = useSidebarStore((s) => s.setTopNavigationVisible);

  useEffect(() => {
    if (!folderId) return;

    setTopNavigationVisible(false);
    return () => setTopNavigationVisible(true);
  }, [folderId, setTopNavigationVisible]);

  const filters = useArtworkFilters({
    folderId,
    currentFolderExists: Boolean(currentFolder),
    topLevelItems,
    folderItems,
    getItemTitle,
    searchText,
    submittedSearchText,
    sortBy,
    filterBy,
    setSearchText,
    setSubmittedSearchText,
    onLoadMore: useCallback(() => {
      if (!folderId && filterBy !== 'folder' && hasNextPage && !isFetchingNextPage) {
        void fetchNextPage();
      }
    }, [fetchNextPage, filterBy, folderId, hasNextPage, isFetchingNextPage]),
    hasNextPage: !folderId && filterBy !== 'folder' ? hasNextPage : false,
    isFetchingNextPage,
  });

  const rename = useArtworkRename({
    onRenameSubmit: renameItem,
  });

  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const { highlightItems } = useDuplicateHighlight(scrollContainerRef);

  const bulkSelection = useAssetBulkSelection<string>();
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const { isSelectionMode, bulkMove } = bulkSelection;

  useEffect(() => {
    if (!isSelectionMode && bulkMove.isOpen) bulkMove.close();
  }, [bulkMove.close, bulkMove.isOpen, isSelectionMode]);

  const itemActions = useArtworkItemActions({
    folderId,
    allItems,
    onDeleteSingleItem: deleteSingleItem,
    onDeleteManyItems: deleteManyItems,
    onMoveItemsToFolder: moveItemsToFolder,
    onRemoveItemFromFolder: removeItemFromFolder,
    onDuplicateItem: duplicateItem,
    onDuplicateItems: duplicateItems,
    onDuplicated: highlightItems,
  });

  const dropFromSelection = useCallback(
    (targetIds: string[]) => {
      for (const id of targetIds) {
        if (bulkSelection.isSelected(id)) bulkSelection.toggle(id, false);
      }
      setOpenMenuId((prev) => (prev && targetIds.includes(prev) ? null : prev));
    },
    [bulkSelection],
  );

  const handleSelectToggle = useCallback(
    (item: ArtworkItem) => {
      const key = getArtworkItemKey(item);
      bulkSelection.toggle(key, !bulkSelection.isSelected(key));
    },
    [bulkSelection],
  );

  const handleCardClick = (item: ArtworkItem) => {
    if (isArtworkFolderItem(item)) {
      filters.clearSearch();
      bulkSelection.exit();
      router.push(routesConstant.artworkFolder(item.id));
      return;
    }

    router.push(routesConstant.artworkEditor(item.id));
  };

  // "Add new folder" is reachable from the floating bulk panel and from each
  // card's own move popover. Whichever one opened the dialog registers here,
  // so the newly created folder is selected back in that same place.
  const onFolderCreatedRef = useRef<(folderId: string) => void>(bulkSelection.bulkMove.setTargetId);

  const openCreateFolderModal = useCallback(
    (onCreated?: (folderId: string) => void) => {
      onFolderCreatedRef.current = onCreated ?? bulkSelection.bulkMove.setTargetId;
      setIsCreateFolderOpen(true);
    },
    [bulkSelection.bulkMove.setTargetId],
  );

  const closeCreateFolderModal = () => {
    setIsCreateFolderOpen(false);
  };

  const handleImportPsdOpenChange = (nextOpen: boolean) => {
    setIsImportPsdOpen(nextOpen);
    if (!nextOpen) {
      importPsd.reset();
    }
  };

  const handleImportCanvaOpenChange = (nextOpen: boolean) => {
    setIsImportCanvaOpen(nextOpen);
    if (!nextOpen) {
      importCanva.reset();
    }
  };

  const handleCreateFolder = async (title: string) => {
    try {
      const nextFolderId = await createFolder(title);
      onFolderCreatedRef.current(nextFolderId);
      setIsCreateFolderOpen(false);
    } catch {
      // Error toast is handled by the API layer.
    }
  };

  const openDeleteDialog = useCallback(
    (targetIds: string[]) => {
      if (targetIds.length === 0) return;
      setOpenMenuId(null);
      itemActions.openDeleteDialog(targetIds, dropFromSelection);
    },
    [dropFromSelection, itemActions],
  );

  const bulkMoveOnMove = useCallback(
    async (targetId: string | number) => {
      const moved = await itemActions.move(bulkSelection.selectedIds, String(targetId));
      return moved;
    },
    [bulkSelection.selectedIds, itemActions],
  );

  const handleOpenImportPsd = useCallback(() => {
    setIsImportPsdOpen(true);
  }, []);

  const handleOpenImportCanva = useCallback(() => {
    setIsImportCanvaOpen(true);
  }, []);

  const handleDeleteSelected = useCallback(() => {
    openDeleteDialog(bulkSelection.selectedIds);
  }, [bulkSelection.selectedIds, openDeleteDialog]);

  const handleAddLibraryFromBulkMove = useCallback(() => {
    openCreateFolderModal(bulkSelection.bulkMove.setTargetId);
  }, [bulkSelection.bulkMove.setTargetId, openCreateFolderModal]);

  const bulkMoveTargets = useMemo(
    () =>
      moveFolderOptions.map((folder) => {
        const folderId = String(folder.id);
        return {
          id: folderId,
          name: folder.name,
          subtitle: `${projectCountsByFolderId[folderId] ?? folder.artworkCount ?? 0} Projects`,
        };
      }),
    [moveFolderOptions, projectCountsByFolderId],
  );

  const movePerCard = useCallback(
    async (itemId: string, targetFolderId: string) => {
      const moved = await itemActions.move([itemId], targetFolderId);
      if (moved) dropFromSelection([itemId]);
      return moved;
    },
    [dropFromSelection, itemActions],
  );

  const handleDuplicateSelected = useCallback(async () => {
    if (bulkSelection.selectedIds.length === 0) return;
    await itemActions.duplicateMany(bulkSelection.selectedIds);
    bulkSelection.exit();
    setOpenMenuId(null);
  }, [bulkSelection, itemActions]);

  const handleDuplicate = useCallback(
    async (itemId: string) => {
      await itemActions.duplicate(itemId);
      setOpenMenuId(null);
    },
    [itemActions],
  );

  const handleRemoveFromFolder = useCallback(
    async (itemId?: string) => {
      if (!itemId) return;
      await itemActions.removeFromFolder(itemId);
      dropFromSelection([itemId]);
    },
    [dropFromSelection, itemActions],
  );

  const handleContextAction = useCallback(
    (action: ArtworkContextAction, itemId?: string) => {
      const targetId = itemId ?? openMenuId;
      setOpenMenuId(null);

      if (action === 'rename') {
        if (targetId) rename.openRename(targetId);
        return;
      }

      if (action === 'duplicate') {
        if (targetId) void handleDuplicate(targetId);
        return;
      }

      if (action === 'remove_from_folder') {
        void handleRemoveFromFolder(targetId ?? undefined);
        return;
      }

      if (action === 'delete' && targetId) {
        openDeleteDialog([targetId]);
      }
      // 'move' is handled per-card by ArtworkCard's own useCardMovePopover
      // (task T9) — it never reaches here.
    },
    [handleDuplicate, handleRemoveFromFolder, openDeleteDialog, openMenuId, rename],
  );

  const handleMenuOpenChange = useCallback((itemId: string, isOpen: boolean) => {
    if (isOpen) {
      setOpenMenuId(itemId);
      return;
    }
    setOpenMenuId((prev) => (prev === itemId ? null : prev));
  }, []);

  return {
    view: {
      activeTab,
      isImportPsdOpen,
      isImportCanvaOpen,
      isCreateFolderOpen,
      setActiveTab,
      openCreateArtwork: createArtwork.open,
      handleImportPsdOpenChange,
      handleImportCanvaOpenChange,
      handleOpenImportPsd,
      handleOpenImportCanva,
      openCreateFolderModal,
      closeCreateFolderModal,
      handleCreateFolder,
      createArtwork,
    },
    collection: {
      allItems,
      currentFolder,
      visibleItems: filters.visibleItems,
      moveFolderOptions,
      projectCountsByFolderId,
      getItemTitle,
      isSearchEmpty: filters.isSearchEmpty,
      isFolderEmpty: filters.isFolderEmpty,
      isRootEmpty: filters.isRootEmpty,
      isFetchingNextPage,
      hasNextPage: filters.hasNextPage,
      isLoading,
      isError,
    },
    filters: {
      searchText,
      submittedSearchText,
      sortBy,
      filterBy,
      setSearchText,
      setSubmittedSearchText,
      setSortBy,
      setFilterBy,
      clearSearch: filters.clearSearch,
    },
    selection: {
      selectedIds: new Set(bulkSelection.selectedIds),
      openMenuId,
      handleSelectToggle,
      handleCardClick,
      movePerCard,
      handleContextAction,
      handleMenuOpenChange,
      openCreateFolderModal,
    },
    bulkSelection,
    itemActions,
    rename: {
      renamingId: rename.renamingId,
      getCardRename: rename.getCardRename,
    },
    refs: {
      scrollContainerRef,
      loadMoreRef: filters.loadMoreRef,
      hiddenInputRef: importPsd.hiddenInputRef,
    },
    importPsd,
    importCanva,
    bulkMoveOnMove,
    handleDuplicateSelected,
    handleDeleteSelected,
    handleAddLibraryFromBulkMove,
    bulkMoveTargets,
    openDeleteDialog,
  };
}
