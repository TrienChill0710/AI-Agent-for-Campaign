'use client';

import type { RefObject } from 'react';
import MoveToLibraryPanel, {
  type MoveScope,
  type MoveTarget,
} from '@/components/library/MoveToLibraryPanel';
import Popover, { type PopoverProps } from '@/components/system/Popover/Popover';

export type { MoveScope, MoveTarget };

interface MoveToLibraryModalProps {
  isOpen: boolean;
  onClose: () => void;
  targets: MoveTarget[];
  selectedId?: number | string | null;
  onSelect: (id: number | string) => void;
  onConfirm?: () => void;
  isMoving?: boolean;
  scope?: MoveScope;
  /** See MoveToLibraryPanel. */
  onAddLibrary?: () => void;
  /** The card this hangs beside. */
  triggerRef?: RefObject<HTMLElement | null>;
  /** Which side of the trigger the panel opens on. */
  placement?: PopoverProps['placement'];
}

export default function MoveToLibraryModal({
  isOpen,
  onClose,
  targets,
  selectedId,
  onSelect,
  onConfirm,
  isMoving,
  scope,
  onAddLibrary,
  triggerRef,
  placement = 'right top',
}: MoveToLibraryModalProps) {
  if (!isOpen || !triggerRef?.current) return null;

  return (
    <Popover
      isOpen
      triggerRef={triggerRef as RefObject<HTMLElement>}
      placement={placement}
      offset={12}
      className='overflow-hidden rounded-2xl'
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => {
          // Keys stay in the popover, so its own Escape has to close it here.
          e.stopPropagation();
          if (e.key === 'Escape') onClose();
        }}
        role='presentation'
      >
        <MoveToLibraryPanel
          targets={targets}
          selectedId={selectedId}
          onSelect={onSelect}
          onClose={onClose}
          onConfirm={onConfirm}
          isMoving={isMoving}
          scope={scope}
          onAddLibrary={onAddLibrary}
        />
      </div>
    </Popover>
  );
}
