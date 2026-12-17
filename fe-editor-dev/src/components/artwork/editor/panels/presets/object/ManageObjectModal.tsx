'use client';

import type React from 'react';
import { useCallback, useRef, useState } from 'react';
import { X } from 'lucide-react';
import ArtworkSelectionToolbar from '@/components/artwork/listing/ArtworkSelectionToolbar';
import { DialogContent, DialogRoot } from '@/components/system/Dialog/Dialog';
import IconButton from '@/components/system/IconButton/IconButton';
import { OBJECT_LIBRARY_TEXT } from '@/constants/artworkObject.constants';
import { useManageObjectActions } from '@/hooks/artwork/useManageObjectActions';
import { useManageObjectLibrary } from '@/hooks/artwork/useManageObjectLibrary';
import { useObjectFolderNavigation } from '@/hooks/artwork/useObjectFolderNavigation';
import type { ArtworkObjectTypeFilter } from '@/stores/artwork/objectStore';
import type { SortKey } from '@/types/artwork.types';
import { Heading } from 'react-aria-components';
import ManageObjectBrowseHeader from './ManageObjectBrowseHeader';
import ManageObjectGrid from './ManageObjectGrid';
import MoveToFolderPanel from './MoveToFolderPanel';

interface ManageObjectModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function ManageObjectModal({
  isOpen,
  onClose,
}: ManageObjectModalProps): React.ReactElement | null {
  const [sortBy, setSortBy] = useState<SortKey>('alphabetical_asc');
  const [typeFilter, setTypeFilter] = useState<ArtworkObjectTypeFilter>('all');
  const { folder, search, setSearch, debouncedSearch, openFolder, backToRoot } =
    useObjectFolderNavigation();

  const gridContainerRef = useRef<HTMLDivElement>(null);

  const { entries, isLoading, isError, retry, hasNextPage, isFetchingNextPage, fetchNextPage } =
    useManageObjectLibrary({
      search: debouncedSearch,
      sortBy,
      typeFilter,
      folder,
      onFolderMissing: backToRoot,
    });

  const {
    objectCounts,
    selectedIds,
    openMenuId,
    renamingId,
    moveState,
    moveFolderId,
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
  } = useManageObjectActions({ entries, isOpen, folder, gridContainerRef });

  // Search/type filter run server-side; without them an empty grid is an empty library/folder.
  const hasFilter = debouncedSearch.trim().length > 0 || (!folder && typeFilter !== 'all');
  const emptyLabel = hasFilter
    ? OBJECT_LIBRARY_TEXT.noResult
    : folder
      ? OBJECT_LIBRARY_TEXT.folderEmpty
      : OBJECT_LIBRARY_TEXT.empty;

  const handleClose = useCallback(() => {
    backToRoot();
    onClose();
  }, [backToRoot, onClose]);

  const buildMovePanel = useCallback(
    (entryId: string) => ({
      isOpen: moveState?.mode === 'anchored' && moveState.anchorId === entryId,
      moveFolderId,
      folders: moveFolderOptions,
      objectCounts,
      onFolderChange: setMoveFolderId,
      onSubmit: submitMove,
      onClose: closeMove,
      onCreateFolder: createAndSelectFolder,
    }),
    [
      moveState,
      moveFolderId,
      moveFolderOptions,
      objectCounts,
      setMoveFolderId,
      submitMove,
      closeMove,
      createAndSelectFolder,
    ],
  );

  if (!isOpen) return null;

  return (
    <DialogRoot
      isOpen={isOpen}
      isDismissable
      width={1180}
      modalClassName='h-[769px]' // design-allow-arbitrary: 769px modal height, matches Figma
      onOpenChange={(open) => {
        if (!open) handleClose();
      }}
    >
      <DialogContent aria-label='Manage object' className='relative'>
        <div className='flex h-20 items-center gap-6 border-b border-(--border-neutral-light) pl-6 pr-2 py-6'>
          <Heading
            slot='title'
            level={2}
            className='t24-semibold m-0 flex-1 text-(--content-neutral-strong)'
          >
            Manage object
          </Heading>
          <IconButton size='48' icon={<X size={24} />} aria-label='Close' onPress={handleClose} />
        </div>

        <ManageObjectBrowseHeader
          folder={folder}
          search={search}
          sortBy={sortBy}
          typeFilter={typeFilter}
          onBackToRoot={backToRoot}
          onSearchChange={setSearch}
          onSortChange={setSortBy}
          onFilterChange={setTypeFilter}
        />

        <ManageObjectGrid
          gridContainerRef={gridContainerRef}
          entries={entries}
          isLoading={isLoading}
          isError={isError}
          onRetry={retry}
          hasNextPage={hasNextPage}
          isFetchingNextPage={isFetchingNextPage}
          fetchNextPage={fetchNextPage}
          emptyLabel={emptyLabel}
          selectedIds={selectedIds}
          openMenuId={openMenuId}
          renamingId={renamingId}
          buildMovePanel={buildMovePanel}
          onToggleSelect={toggleSelect}
          onOpenFolder={openFolder}
          onMenuOpenChange={(id, open) => setOpenMenuId(open ? id : null)}
          onRename={startRename}
          onDuplicate={(id) => runDuplicate([id])}
          onMoveToFolder={openAnchoredMove}
          onDelete={(id) => requestDelete([id])}
          onRemoveFromFolder={folder ? removeFromFolder : undefined}
          onRenameSave={renameEntry}
          onRenameCancel={cancelRename}
        />

        {selectedIds.size >= 1 && (
          <div className='pointer-events-none absolute inset-x-0 bottom-0 z-10 flex flex-col items-center gap-2 px-6 pb-6'>
            {moveState?.mode === 'floating' && (
              <div className='pointer-events-auto'>
                <MoveToFolderPanel
                  moveFolderId={moveFolderId}
                  folders={moveFolderOptions}
                  objectCounts={objectCounts}
                  onClose={closeMove}
                  onCreateFolder={createAndSelectFolder}
                  onMoveFolderChange={setMoveFolderId}
                  onSubmit={submitMove}
                />
              </div>
            )}
            <div className='pointer-events-auto'>
              <ArtworkSelectionToolbar
                selectedCount={selectedIds.size}
                onClearSelection={() => {
                  clearSelection();
                  closeMove();
                }}
                onMoveToFolder={openFloatingMove}
                onDuplicate={() => runDuplicate([...selectedIds])}
                onDelete={() => requestDelete([...selectedIds])}
              />
            </div>
          </div>
        )}
      </DialogContent>
    </DialogRoot>
  );
}
