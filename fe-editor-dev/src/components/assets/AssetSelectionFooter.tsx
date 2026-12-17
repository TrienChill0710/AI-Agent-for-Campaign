'use client';

import { useEffect } from 'react';
import MoveToLibraryPanel, {
  MOVE_SCOPE_COPY,
  type MoveScope,
  type MoveTarget,
} from '@/components/library/MoveToLibraryPanel';
import MultiSelectToolbar from '@/components/library/MultiSelectToolbar';
import AssetUploadSummary from '@/components/assets/AssetUploadSummary';
import UploadFileList, { type UploadFile } from '@/components/upload/UploadFileList';
import type { AssetBulkSelection } from '@/hooks/assets/useAssetBulkSelection';

interface BulkMove {
  targets: MoveTarget[];
  onMove: (targetId: MoveTarget['id']) => Promise<boolean>;
  isMoving?: boolean;
  scope?: MoveScope;
  /** Called as the Move panel opens, so the targets can be loaded only then. */
  onOpen?: () => void;
  onAddLibrary?: () => void;
}

interface AssetSelectionFooterProps<Id extends number | string = number> {
  selection: AssetBulkSelection<Id>;
  onDuplicate: () => void;
  onDelete: () => void;
  move: BulkMove;
  uploads?: {
    files: UploadFile[];
    onClose: () => void;
    onCancel?: (ids: string[]) => void;
    destination?: string;
    collectionHref?: (collectionId: number) => string;
    legacy?: boolean;
  };
  isBusy?: boolean;
  isMoveDisabled?: boolean;
}

/** What sits under an asset grid: the upload list, and the toolbar acting on the selection. */
export default function AssetSelectionFooter<Id extends number | string = number>({
  selection,
  onDuplicate,
  onDelete,
  move,
  uploads,
  isMoveDisabled,
  isBusy = false,
}: AssetSelectionFooterProps<Id>) {
  const { bulkMove } = selection;
  const { isOpen: isMoveOpen, close: closeMove } = bulkMove;

  // The panel is not an overlay, so nothing else closes it on Escape. A search field that
  // clears itself on Escape marks the event handled, and the panel stays. Focus leaves the
  // Move button too, or the Escape key would draw its keyboard ring.
  useEffect(() => {
    if (!isMoveOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
      closeMove();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isMoveOpen, closeMove]);

  const confirmMove = async () => {
    if (bulkMove.targetId === null) return;
    if (await move.onMove(bulkMove.targetId)) selection.exit();
  };

  return (
    <>
      {uploads?.legacy && (
        <UploadFileList
          files={uploads.files}
          onClose={uploads.onClose}
          className='right-3 bottom-3'
        />
      )}
      {uploads && !uploads.legacy && (
        <AssetUploadSummary
          files={uploads.files}
          onClose={uploads.onClose}
          onCancel={uploads.onCancel}
          destination={uploads.destination}
          collectionHref={uploads.collectionHref}
        />
      )}
      {selection.isSelectionMode && (
        <MultiSelectToolbar
          count={selection.selectedIds.length}
          onClear={selection.exit}
          isDisabled={isBusy}
          isMoveDisabled={isMoveDisabled}
          onDuplicate={onDuplicate}
          onDelete={onDelete}
          onMove={() => {
            if (!bulkMove.isOpen) move.onOpen?.();
            bulkMove.toggle();
          }}
          moveLabel={MOVE_SCOPE_COPY[move.scope ?? 'library'].title}
          isMoveOpen={bulkMove.isOpen}
          movePanel={
            bulkMove.isOpen ? (
              <MoveToLibraryPanel
                isFloating
                targets={move.targets}
                selectedId={bulkMove.targetId}
                onSelect={bulkMove.setTargetId}
                onClose={bulkMove.close}
                onConfirm={confirmMove}
                isMoving={move.isMoving}
                scope={move.scope}
                onAddLibrary={move.onAddLibrary}
              />
            ) : undefined
          }
        />
      )}
    </>
  );
}
