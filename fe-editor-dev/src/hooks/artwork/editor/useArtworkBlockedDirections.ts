'use client';

import { useMemo } from 'react';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { getBlockedDirections, type ArtworkLayoutDirection } from '@/stores/artworkEditorStore';

/**
 * Computes the blocked neighbor directions for every layout board. Used by edge controls
 * and chrome overlays to hide direction buttons that would overlap another board.
 */
export function useArtworkBlockedDirections(
  layouts: readonly ArtworkLayoutItem[],
): Map<string, Set<ArtworkLayoutDirection>> {
  return useMemo(() => {
    const map = new Map<string, Set<ArtworkLayoutDirection>>();
    for (const board of layouts) {
      map.set(board.id, getBlockedDirections(board, layouts));
    }
    return map;
  }, [layouts]);
}
