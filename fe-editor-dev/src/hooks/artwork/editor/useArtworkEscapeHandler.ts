'use client';

import { useCallback } from 'react';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import type { ArtworkGroupEditContext } from '@/hooks/artwork/editor/useArtworkGroupEditContext';

type Params = {
  groupEditContext: ArtworkGroupEditContext;
  activeLayoutId: string;
  hasLayerSelection: boolean;
  clearSelection: () => void;
};

/**
 * Builds the Escape handler used by `useArtworkKeyboardShortcuts`.
 *
 * Order of precedence:
 * 1. When inside an entered group, Escape re-selects the group root (exits child mode).
 * 2. When one or more layers are selected, Escape clears the selection.
 * 3. Otherwise returns false so the caller can fall through.
 */
export function useArtworkEscapeHandler({
  groupEditContext,
  activeLayoutId,
  hasLayerSelection,
  clearSelection,
}: Params): () => boolean {
  return useCallback(() => {
    if (groupEditContext.isChildSelection && groupEditContext.enteredGroup) {
      useArtworkEditorStore
        .getState()
        .selectLayer(
          groupEditContext.enteredGroupLayoutId ?? activeLayoutId,
          groupEditContext.enteredGroup.id,
          'object',
        );
      return true;
    }
    if (hasLayerSelection) {
      clearSelection();
      return true;
    }
    return false;
  }, [groupEditContext, activeLayoutId, hasLayerSelection, clearSelection]);
}
