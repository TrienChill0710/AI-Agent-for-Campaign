'use client';

import type React from 'react';
import { useCallback, useMemo } from 'react';
import { DndContext } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { useSortableReorderList } from '@/hooks/useSortableReorderList';
import { usePageIds } from '@/stores/artworkEditorStore';
import ArtworkPageRow, { type ArtworkPageRowHandlers } from './ArtworkPageRow';

interface ArtworkPagesSortableListProps {
  renamingId: number | null;
  handlers: ArtworkPageRowHandlers;
  onReorder: (id: number, toIndex: number) => void;
}

/** Vertical dnd-kit sortable list — pattern copied from OptionValueList (handle-only listeners). */
export default function ArtworkPagesSortableList({
  renamingId,
  handlers,
  onReorder,
}: ArtworkPagesSortableListProps): React.ReactElement {
  const pageIds = usePageIds();
  // dnd-kit ids are strings in the shared hook; page ids are numbers.
  const sortableIds = useMemo(() => pageIds.map(String), [pageIds]);
  const canReorder = pageIds.length >= 2;

  const handleReorder = useCallback(
    (fromIndex: number, toIndex: number) => onReorder(pageIds[fromIndex], toIndex),
    [onReorder, pageIds],
  );
  const { dndContextProps } = useSortableReorderList(sortableIds, handleReorder);

  return (
    <DndContext {...dndContextProps}>
      <SortableContext items={sortableIds} strategy={verticalListSortingStrategy}>
        <div className='flex w-full flex-col gap-2.5'>
          {pageIds.map((pageId) => (
            <ArtworkPageRow
              key={pageId}
              pageId={pageId}
              isRenaming={pageId === renamingId}
              canReorder={canReorder}
              canDelete={pageIds.length > 1}
              handlers={handlers}
            />
          ))}
        </div>
      </SortableContext>
    </DndContext>
  );
}
