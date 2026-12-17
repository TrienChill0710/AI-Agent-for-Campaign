'use client';

import { useState } from 'react';
import type { CardRenameFieldStyle } from '@/components/library/CardRenameField';

const ARTWORK_RENAME_FIELD: CardRenameFieldStyle = {
  inputFont: 't14-regular',
  placeholder: '',
  saveButtonClassName: 'h-full w-12',
  saveIconSize: 24,
};

interface UseArtworkRenameParams {
  onRenameSubmit: (itemId: string, title: string) => Promise<void>;
  onRenameOpen?: () => void;
}

/**
 * Which item is being renamed, plus a save that goes through the shared
 * CardRenameField. The field owns the value, focus/select-on-open and the
 * empty-name error itself (via its emptyMessage prop), so this hook only
 * needs to track "which item" and "is a save in flight".
 */
export function useArtworkRename({ onRenameSubmit, onRenameOpen }: UseArtworkRenameParams) {
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [isRenameSubmitting, setIsRenameSubmitting] = useState(false);

  const openRename = (itemId: string) => {
    if (isRenameSubmitting) return;
    setRenamingId(itemId);
    onRenameOpen?.();
  };

  const cancelRename = () => {
    if (isRenameSubmitting) return;
    setRenamingId(null);
  };

  const save = async (name: string) => {
    if (!renamingId || isRenameSubmitting) return;

    const itemId = renamingId;
    setIsRenameSubmitting(true);
    try {
      await onRenameSubmit(itemId, name);
      setRenamingId((prev) => (prev === itemId ? null : prev));
    } finally {
      setIsRenameSubmitting(false);
    }
  };

  /** Rename props for a card, or undefined when this item isn't being renamed. */
  const getCardRename = (itemKey: string) =>
    renamingId === itemKey
      ? {
          isEditing: true,
          isSaving: isRenameSubmitting,
          emptyMessage: 'Name cannot be empty',
          maxLength: 100,
          field: ARTWORK_RENAME_FIELD,
          onSave: save,
          onCancel: cancelRename,
        }
      : undefined;

  return {
    renamingId,
    isRenameSubmitting,
    openRename,
    cancelRename,
    save,
    getCardRename,
  };
}
