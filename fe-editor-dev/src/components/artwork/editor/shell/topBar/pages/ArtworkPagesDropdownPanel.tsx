'use client';

import type React from 'react';
import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Loader2, Plus } from 'lucide-react';
import { Button as RACButton } from 'react-aria-components';
import { MAX_ARTWORK_PAGES } from '@/constants/artworkEditor.constants';
import { useDuplicatePageWithSaveConfirm } from '@/hooks/artwork/editor/useDuplicatePageWithSaveConfirm';
import type { ArtworkPageOperations } from '@/hooks/artwork/editor/useArtworkPageOperations';
import { permanentDeleteCopy, useConfirmDelete } from '@/hooks/assets/useConfirmDelete';
import {
  useArtworkEditorActions,
  useArtworkEditorStore,
  usePageCount,
  usePendingPageOp,
} from '@/stores/artworkEditorStore';
import type { ArtworkPageRowHandlers } from './ArtworkPageRow';
import ArtworkPagesSortableList from './ArtworkPagesSortableList';

interface ArtworkPagesDropdownPanelProps {
  operations: ArtworkPageOperations;
  saveSilently: () => Promise<void>;
  /** Popover close — invoked right before a confirm modal opens (Figma: modal
   *  shows over the dimmed editor, dropdown is not visible behind it). */
  onRequestClose: () => void;
}

/**
 * Centres the active page row in the scrollable list. Adjusts the list's own
 * `scrollTop` instead of `scrollIntoView`, which would also scroll the
 * editor's `overflow: hidden` ancestors and shift the whole editor.
 */
export function scrollActivePageIntoView(list: HTMLElement): void {
  const row = list.querySelector<HTMLElement>('[aria-current="true"]');
  if (!row) return;
  const listRect = list.getBoundingClientRect();
  const rowRect = row.getBoundingClientRect();
  const rowTopInList = rowRect.top - listRect.top + list.scrollTop;
  list.scrollTop = Math.max(0, rowTopInList - (list.clientHeight - rowRect.height) / 2);
}

/** Header ("Pages" + "+ New") and scrollable page list. Figma: 9547:228277 / 9547:228325. */
export default function ArtworkPagesDropdownPanel({
  operations,
  saveSilently,
  onRequestClose,
}: ArtworkPagesDropdownPanelProps): React.ReactElement {
  const [renamingId, setRenamingId] = useState<number | null>(null);
  const { confirm, close: closeDeleteModal } = useConfirmDelete();
  const { switchPage } = useArtworkEditorActions();
  const pendingPageOp = usePendingPageOp();
  const isAtPageLimit = usePageCount() >= MAX_ARTWORK_PAGES;
  const listRef = useRef<HTMLDivElement>(null);
  const { addPage, renamePage, deletePage, reorderPages } = operations;
  const duplicateWithConfirm = useDuplicatePageWithSaveConfirm(operations, saveSilently);

  // The panel mounts each time the popover opens — bring the open page into view
  // (with 20 pages the active one can sit below the fold).
  useLayoutEffect(() => {
    if (listRef.current) scrollActivePageIntoView(listRef.current);
  }, []);

  const isAdding = pendingPageOp?.type === 'add';
  const isBusy = pendingPageOp !== null;

  const handleAdd = async () => {
    if (!(await addPage())) return;
    // New page is appended last — scroll it into view once rendered.
    requestAnimationFrame(() => {
      const list = listRef.current;
      if (list) list.scrollTop = list.scrollHeight;
    });
  };

  const handleCommitRename = useCallback(
    (id: number, name: string) => {
      setRenamingId(null);
      void renamePage(id, name);
    },
    [renamePage],
  );

  const handleDuplicate = useCallback(
    (id: number) => {
      void duplicateWithConfirm(id, onRequestClose);
    },
    [duplicateWithConfirm, onRequestClose],
  );

  const handleDelete = useCallback(
    (id: number) => {
      onRequestClose();
      // Name the target page: "this page" reads as the ACTIVE page, but the row
      // being deleted can be any page in the list.
      const pageName = useArtworkEditorStore
        .getState()
        .pageMeta.find((page) => page.id === id)?.name;
      confirm({
        title: pageName ? `Delete "${pageName}"?` : 'Delete this page?',
        description: permanentDeleteCopy('page and all its data'),
        // The modal stays locked until the request settles; close only on success.
        onConfirm: async () => {
          if (await deletePage(id)) closeDeleteModal();
        },
      });
    },
    [closeDeleteModal, confirm, deletePage, onRequestClose],
  );

  // Picking a page closes the dropdown so the seller sees that page's canvas.
  const handleSelect = useCallback(
    (id: number) => {
      switchPage(id);
      onRequestClose();
    },
    [onRequestClose, switchPage],
  );

  const handlers = useMemo<ArtworkPageRowHandlers>(
    () => ({
      onSelect: handleSelect,
      onStartRename: setRenamingId,
      onCommitRename: handleCommitRename,
      onDuplicate: handleDuplicate,
      onDelete: handleDelete,
    }),
    [handleSelect, handleCommitRename, handleDuplicate, handleDelete],
  );

  // Defensive: the global canvas-shortcuts listener is on `window` and only
  // ignores editable targets (inputs). Selection is already cleared on every
  // page transition, so this is belt-and-suspenders against a stray
  // Delete/Ctrl+A/Ctrl+D reaching the canvas while a row/menu button here has
  // focus.
  const stopShortcutPropagation = (event: React.KeyboardEvent) => {
    if (
      event.key === 'Delete' ||
      event.key === 'Backspace' ||
      ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() !== 'z')
    ) {
      event.stopPropagation();
    }
  };

  return (
    <div
      className='flex w-59 flex-col overflow-hidden rounded-2xl bg-(--background-common-surface) shadow-(--effect-elevation-bottom-100)'
      onKeyDown={stopShortcutPropagation}
    >
      <div className='flex w-full items-center justify-between border-b border-(--border-neutral-light) p-4'>
        <p className='text-(--content-neutral-strong) t14-semibold'>Pages</p>
        <RACButton
          isDisabled={isBusy || isAtPageLimit}
          className='flex cursor-pointer items-center gap-2 rounded-xl text-(--content-primary-default) t12-medium disabled:cursor-not-allowed disabled:opacity-50'
          onPress={() => void handleAdd()}
        >
          {isAdding ? (
            <Loader2 size={16} className='animate-spin' aria-label='Adding page' />
          ) : (
            <Plus size={16} aria-hidden='true' />
          )}
          New
        </RACButton>
      </div>
      <div ref={listRef} className='max-h-85 w-full overflow-y-auto p-2'>
        <ArtworkPagesSortableList
          renamingId={renamingId}
          handlers={handlers}
          onReorder={reorderPages}
        />
      </div>
    </div>
  );
}
