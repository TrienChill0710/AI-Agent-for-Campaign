'use client';

import { useCallback, useRef, useState } from 'react';
import type { MoveScope, MoveTarget } from '@/components/library/MoveToLibraryModal';

type MoveTargetId = MoveTarget['id'];

/** What a grid card needs to offer Move from its menu. */
export interface CardMove {
  targets: MoveTarget[];
  scope?: MoveScope;
  isMoving?: boolean;
  /** Resolves true once the move landed, so the popover can close. */
  onMove: (targetId: MoveTargetId) => Promise<boolean>;
  /** Called as the Move popover opens, so the targets can be loaded only then. */
  onOpen?: () => void;
}

/** Owns the popover a card opens beside itself; it closes only once the move has landed. */
export function useCardMovePopover(onMove?: CardMove['onMove'], onOpen?: CardMove['onOpen']) {
  const triggerRef = useRef<HTMLDivElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [targetId, setTargetId] = useState<MoveTargetId | null>(null);

  const open = useCallback(() => {
    onOpen?.();
    setIsOpen(true);
  }, [onOpen]);

  const close = useCallback(() => {
    setIsOpen(false);
    setTargetId(null);
  }, []);

  const confirm = useCallback(async () => {
    if (!onMove || targetId === null || !(await onMove(targetId))) return;
    close();
  }, [onMove, targetId, close]);

  return {
    triggerRef,
    isOpen,
    open,
    modalProps: {
      triggerRef,
      isOpen,
      onClose: close,
      selectedId: targetId,
      onSelect: setTargetId,
      onConfirm: onMove ? confirm : undefined,
    },
  };
}
