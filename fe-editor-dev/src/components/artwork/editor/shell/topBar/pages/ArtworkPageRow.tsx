'use client';

import type React from 'react';
import { memo, useState } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import classNames from 'classnames';
import { GripVertical, Loader2 } from 'lucide-react';
import { Button as RACButton, Focusable } from 'react-aria-components';
import { useArtworkEditorStore, usePageMeta } from '@/stores/artworkEditorStore';
import ArtworkPageRenameInput from './ArtworkPageRenameInput';
import ArtworkPageRowActionsMenu, { type ArtworkPageRowAction } from './ArtworkPageRowActionsMenu';

/** Stable callbacks shared by every row (memoised once by the panel). */
export interface ArtworkPageRowHandlers {
  onSelect: (id: number) => void;
  onStartRename: (id: number) => void;
  onCommitRename: (id: number, name: string) => void;
  onDuplicate: (id: number) => void;
  onDelete: (id: number) => void;
}

interface ArtworkPageRowProps {
  pageId: number;
  isRenaming: boolean;
  /** Only 1 page overall → no drag handle (Figma: single-page row has no reorder icon). */
  canReorder: boolean;
  canDelete: boolean;
  handlers: ArtworkPageRowHandlers;
}

/**
 * One page row. Memoised and subscribed to its OWN meta / active flag / busy
 * flag only, so renaming or switching re-renders just the affected rows.
 */
function ArtworkPageRow({
  pageId,
  isRenaming,
  canReorder,
  canDelete,
  handlers,
}: ArtworkPageRowProps): React.ReactElement | null {
  const page = usePageMeta(pageId);
  const isActive = useArtworkEditorStore((s) => s.activePageId === pageId);
  // This row's request is in flight (rename / duplicate / delete) → spinner here.
  const isBusy = useArtworkEditorStore((s) => s.pendingPageOp?.pageId === pageId);
  // Another non-reorder op is in flight → actions/drag disabled, selecting stays allowed.
  const isLocked = useArtworkEditorStore(
    (s) => s.pendingPageOp !== null && s.pendingPageOp.type !== 'reorder',
  );
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: String(pageId), disabled: !canReorder || isRenaming || isLocked });

  if (!page) return null;

  const handleAction = (action: ArtworkPageRowAction) => {
    setIsMenuOpen(false);
    if (action === 'rename') handlers.onStartRename(pageId);
    else if (action === 'duplicate') handlers.onDuplicate(pageId);
    else if (action === 'delete') handlers.onDelete(pageId);
  };

  if (isRenaming) {
    return (
      <div className='flex h-10 w-full items-center gap-2 rounded-xl p-2'>
        <ArtworkPageRenameInput
          name={page.name}
          onCommit={(name) => handlers.onCommitRename(pageId, name)}
        />
      </div>
    );
  }

  return (
    <div
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        zIndex: isDragging ? 10 : undefined,
      }}
      aria-busy={isBusy || undefined}
      className={classNames(
        'group relative flex h-10 w-full items-center justify-between gap-2 rounded-xl p-2 transition-colors',
        (isActive || isMenuOpen) && 'bg-(--background-neutral-light)',
        !isActive && !isMenuOpen && 'hover:bg-(--background-neutral-light)',
      )}
    >
      {canReorder && (
        <Focusable>
          <button
            ref={setActivatorNodeRef}
            type='button'
            aria-label='Reorder page'
            disabled={isLocked}
            className={classNames(
              'flex size-6 shrink-0 cursor-grab items-center justify-center rounded p-1 text-(--content-neutral-medium) touch-none disabled:cursor-not-allowed disabled:opacity-50',
              isDragging && 'cursor-grabbing',
            )}
            {...attributes}
            {...listeners}
          >
            <GripVertical size={16} aria-hidden='true' />
          </button>
        </Focusable>
      )}
      <RACButton
        aria-current={isActive ? 'true' : undefined}
        className='flex min-w-0 flex-1 items-center gap-2 text-left outline-none'
        onPress={() => handlers.onSelect(pageId)}
      >
        <span className='min-w-0 flex-1 truncate text-(--content-neutral-strong) t14-medium'>
          {page.name}
        </span>
      </RACButton>

      {isBusy ? (
        <span className='flex size-6 shrink-0 items-center justify-center text-(--content-neutral-medium)'>
          <Loader2 size={16} className='animate-spin' aria-label='Saving page' />
        </span>
      ) : (
        <div
          className={classNames(
            'shrink-0',
            isMenuOpen ? 'visible' : 'invisible group-focus-within:visible group-hover:visible',
          )}
        >
          <ArtworkPageRowActionsMenu
            canDelete={canDelete}
            isDisabled={isLocked}
            isMenuOpen={isMenuOpen}
            onMenuOpenChange={setIsMenuOpen}
            onAction={handleAction}
          />
        </div>
      )}
    </div>
  );
}

export default memo(ArtworkPageRow);
