'use client';

import { useCallback } from 'react';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import type { ArtworkSmartGuidesApi } from '@/hooks/artwork/editor/useArtworkSmartGuides';

/**
 * Moves a layout board, optionally snapping it to alignment guides computed against all boards.
 * Reads the latest layouts from the store so drag coordinates stay consistent even when other
 * boards shift during the same drag session.
 */
export function useArtworkLayoutMoveWithSnap(
  onMoveLayout: (layoutId: string, x: number, y: number) => void,
  smartGuides: ArtworkSmartGuidesApi,
) {
  return useCallback(
    (layoutId: string, x: number, y: number) => {
      const allLayouts = useArtworkEditorStore.getState().layoutItems;
      const dragged = allLayouts.find((l) => l.id === layoutId);
      if (!dragged) {
        onMoveLayout(layoutId, x, y);
        return;
      }
      const snapped = smartGuides.computeLayoutSnap(dragged, x, y, allLayouts, !dragged.locked);
      onMoveLayout(layoutId, snapped.x, snapped.y);
    },
    [onMoveLayout, smartGuides],
  );
}
