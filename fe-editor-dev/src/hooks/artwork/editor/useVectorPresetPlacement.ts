'use client';

import { useCallback } from 'react';
import type { VectorPresetKind } from '@makeit-pod/core/personalization/library';
import { insertVectorLayer } from '@/lib/artwork/vectorInsertion';
import { isArtworkVectorLayer } from '@makeit-pod/core/artwork/layers/vector/schema';
import { focusBoardIntoView } from '@/stores/artwork/boardFocus';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';

export function useVectorPresetPlacement(
  resolveInsertTargetBoard: () => ArtworkLayoutItem | null,
  viewportSize: { width: number; height: number },
) {
  const addVectorAtCenter = useCallback(
    async (
      src: string | undefined,
      kind: VectorPresetKind = 'vector',
      name?: string,
      isMonochrome?: boolean,
    ) => {
      const board = resolveInsertTargetBoard();
      if (!board) return null;

      const { camera, visibleRect } = focusBoardIntoView(viewportSize, board);

      return insertVectorLayer({
        board,
        viewport: viewportSize,
        camera,
        src,
        kind,
        name,
        isMonochrome,
        visibleRect,
        existingCount: (board.layers ?? []).filter(isArtworkVectorLayer).length,
      });
    },
    [resolveInsertTargetBoard, viewportSize],
  );

  return { addVectorAtCenter };
}
