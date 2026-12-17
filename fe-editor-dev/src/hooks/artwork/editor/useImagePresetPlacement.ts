'use client';

import { useCallback } from 'react';
import { insertImageLayer, type ImagePresetKind } from '@/lib/artwork/imageInsertion';
import { isArtworkImageLayer } from '@makeit-pod/core/artwork/layers/image/schema';
import { focusBoardIntoView } from '@/stores/artwork/boardFocus';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';

export type { ImagePresetKind };

export function useImagePresetPlacement(
  resolveInsertTargetBoard: () => ArtworkLayoutItem | null,
  viewportSize: { width: number; height: number },
) {
  const addPresetAtCenter = useCallback(
    async (src: string, kind: ImagePresetKind = 'image', name?: string) => {
      const board = resolveInsertTargetBoard();
      if (!board) return null;

      const { camera, visibleRect } = focusBoardIntoView(viewportSize, board);

      return insertImageLayer({
        board,
        viewport: viewportSize,
        camera,
        src,
        kind,
        name,
        visibleRect,
        existingCount: (board.layers ?? []).filter(isArtworkImageLayer).length,
      });
    },
    [resolveInsertTargetBoard, viewportSize],
  );

  return { addPresetAtCenter };
}
