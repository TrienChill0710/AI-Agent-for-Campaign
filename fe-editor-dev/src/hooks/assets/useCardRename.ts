'use client';

import { useState } from 'react';

/** Only one card is renamed at a time: its fields pull focus back, so two would fight over it. */
let closeActiveRename: (() => void) | null = null;

export const closeActiveCardRename = () => closeActiveRename?.();

/**
 * A card's inline rename. It waits for the save: US-13B EC-05 keeps the field
 * open with the typed name when the API fails, so a rename that resolves to
 * `false` (or throws) leaves it editing.
 */
export function useCardRename(onRename?: (name: string) => unknown) {
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const startEditing = () => {
    closeActiveRename?.();
    closeActiveRename = () => setIsEditing(false);
    setIsEditing(true);
  };

  const onSave = async (name: string) => {
    setIsSaving(true);
    const saved = await Promise.resolve(onRename?.(name)).catch(() => false);
    setIsSaving(false);
    if (saved !== false) setIsEditing(false);
  };

  return {
    isEditing,
    startEditing,
    rename: { isEditing, isSaving, onSave, onCancel: () => setIsEditing(false) },
  };
}
