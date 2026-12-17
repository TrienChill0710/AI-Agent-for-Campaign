'use client';

import { useCallback, useState } from 'react';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';

type ArtworkTitleEditing = {
  /** Id of the layout whose title is currently being edited, or null. */
  editingLayoutId: string | null;
  /** Activate a board and put its title into edit mode. */
  startEditTitle: (layoutId: string) => void;
  /** Commit a new title for a board and leave edit mode. */
  renameTitle: (layoutId: string, name: string) => void;
  /** Leave edit mode without committing. */
  cancelEditTitle: () => void;
};

/**
 * Owns the "which layout title is being edited" state plus the stable, board-agnostic
 * handlers the board cards bind their own id to. Kept out of the view so the handlers stay
 * referentially stable (they never close over per-board values) and the memoized
 * ArtworkBoardCard isn't invalidated on every parent render.
 */
export function useArtworkTitleEditing(): ArtworkTitleEditing {
  const [editingLayoutId, setEditingLayoutId] = useState<string | null>(null);
  const setActiveLayoutId = useArtworkEditorStore((s) => s.setActiveLayoutId);
  const renameLayout = useArtworkEditorStore((s) => s.renameLayout);

  const startEditTitle = useCallback(
    (layoutId: string) => {
      setActiveLayoutId(layoutId);
      setEditingLayoutId(layoutId);
    },
    [setActiveLayoutId],
  );

  const renameTitle = useCallback(
    (layoutId: string, name: string) => {
      renameLayout(layoutId, name);
      setEditingLayoutId(null);
    },
    [renameLayout],
  );

  const cancelEditTitle = useCallback(() => setEditingLayoutId(null), []);

  return { editingLayoutId, startEditTitle, renameTitle, cancelEditTitle };
}
