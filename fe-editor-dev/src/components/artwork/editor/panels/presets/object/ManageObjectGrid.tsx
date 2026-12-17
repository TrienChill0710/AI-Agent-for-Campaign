'use client';

import type React from 'react';
import type { RefObject } from 'react';
import NoResult from '@/assets/images/common/no-result.svg';
import InfiniteScroll from '@/components/common/InfiniteScroll';
import type { ArtworkLibraryEntry, ArtworkObjectFolder } from '@/stores/artwork/objectStore';
import CardGridSkeleton from '../shared/CardGridSkeleton';
import ManageObjectCard, { type CardMovePanel } from './ManageObjectCard';
import ObjectLibraryLoadError from './ObjectLibraryLoadError';

interface ManageObjectGridProps {
  gridContainerRef: RefObject<HTMLDivElement | null>;
  entries: ArtworkLibraryEntry[];
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  fetchNextPage: () => void;
  /** Shown when the grid has no entries (empty library/folder, or no match). */
  emptyLabel: string;
  selectedIds: Set<string>;
  openMenuId: string | null;
  renamingId: string | null;
  buildMovePanel: (entryId: string) => CardMovePanel;
  onToggleSelect: (id: string) => void;
  onOpenFolder: (folder: ArtworkObjectFolder) => void;
  onMenuOpenChange: (id: string, isOpen: boolean) => void;
  onRename: (id: string) => void;
  onDuplicate: (id: string) => void;
  onMoveToFolder: (id: string) => void;
  onDelete: (id: string) => void;
  /** Set inside a folder: objects get a "Remove from folder" action. */
  onRemoveFromFolder?: (id: string) => void;
  onRenameSave: (id: string, name: string) => void;
  onRenameCancel: () => void;
}

export default function ManageObjectGrid({
  gridContainerRef,
  entries,
  isLoading,
  isError,
  onRetry,
  hasNextPage,
  isFetchingNextPage,
  fetchNextPage,
  emptyLabel,
  selectedIds,
  openMenuId,
  renamingId,
  buildMovePanel,
  onToggleSelect,
  onOpenFolder,
  onMenuOpenChange,
  onRename,
  onDuplicate,
  onMoveToFolder,
  onDelete,
  onRemoveFromFolder,
  onRenameSave,
  onRenameCancel,
}: ManageObjectGridProps): React.ReactElement {
  return (
    <div ref={gridContainerRef} className='relative flex min-h-100 flex-1 flex-col'>
      <InfiniteScroll
        hasNextPage={hasNextPage}
        isFetchingNextPage={isFetchingNextPage}
        fetchNextPage={fetchNextPage}
        className='flex min-h-0 flex-1 flex-col px-6 pb-6'
      >
        {isLoading ? (
          <CardGridSkeleton
            count={10}
            className='grid grid-cols-2 gap-6 pt-1 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5'
          />
        ) : isError ? (
          <ObjectLibraryLoadError onRetry={onRetry} />
        ) : entries.length === 0 ? (
          <div className='flex flex-1 flex-col items-center justify-start gap-2 pt-5'>
            <NoResult className='height-148 width-148 shrink-0' />
            <p className='m-0 t16-medium text-(--content-neutral-strong)'>{emptyLabel}</p>
          </div>
        ) : (
          // Same column ladder as `ArtworkGrid`; the modal caps at `100vw - 48px`, so viewport breakpoints track its width.
          <div className='grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5'>
            {entries.map((entry) => (
              // `data-item-key` is how `useDuplicateHighlight` finds fresh copies (same as `ArtworkGrid`).
              <div key={entry.id} data-item-key={entry.id} className='rounded-3xl'>
                <ManageObjectCard
                  entry={entry}
                  isSelected={selectedIds.has(entry.id)}
                  isSelectionMode={selectedIds.size > 0}
                  isMenuOpen={openMenuId === entry.id}
                  isRenaming={renamingId === entry.id}
                  movePanel={buildMovePanel(entry.id)}
                  onToggleSelect={onToggleSelect}
                  onOpen={entry.kind === 'folder' ? () => onOpenFolder(entry) : undefined}
                  onMenuOpenChange={onMenuOpenChange}
                  onRename={() => onRename(entry.id)}
                  onDuplicate={() => onDuplicate(entry.id)}
                  onMoveToFolder={() => onMoveToFolder(entry.id)}
                  onDelete={() => onDelete(entry.id)}
                  onRemoveFromFolder={
                    onRemoveFromFolder ? () => onRemoveFromFolder(entry.id) : undefined
                  }
                  onRenameSave={(name) => onRenameSave(entry.id, name)}
                  onRenameCancel={onRenameCancel}
                />
              </div>
            ))}
          </div>
        )}
      </InfiniteScroll>
    </div>
  );
}
