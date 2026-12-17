'use client';

import { useCallback } from 'react';
import type { ElementPresetType } from '@/components/artwork/editor/panels/presets/element/ElementPresetPanel';
import { computeInsertionPlacement } from '@makeit-pod/core/artwork/insertion/insertionSizing';
import { focusBoardIntoView } from '@/stores/artwork/boardFocus';
import { useArtworkEditorActions, useArtworkEditorStore } from '@/stores/artworkEditorStore';
import { layerUIForKind } from '@/components/artwork/editor/layers/layerUIOf';
import { artworkLayerSet } from '@/lib/artwork/layerSet';

type Params = {
  cancelTextPlacement: () => void;
  resolveInsertTargetBoard: () => {
    id: string;
    xCoordinate: number;
    yCoordinate: number;
    width: number;
    height: number;
  } | null;
  viewportSize: { width: number; height: number };
};

export function useArtworkElementPlacement({
  cancelTextPlacement,
  resolveInsertTargetBoard,
  viewportSize,
}: Params) {
  const { addLayer } = useArtworkEditorActions();

  const handleSelectElement = useCallback(
    (type: ElementPresetType, template?: string) => {
      cancelTextPlacement();
      const board = resolveInsertTargetBoard();
      if (!board) return;

      const { camera, visibleRect } = focusBoardIntoView(viewportSize, board);

      const storeBoard = useArtworkEditorStore
        .getState()
        .layoutItems.find((b) => b.id === board.id);
      const isSameKind = artworkLayerSet.byKind(type)?.isLayer;
      const existingCount = isSameKind ? (storeBoard?.layers ?? []).filter(isSameKind).length : 0;

      const placement = computeInsertionPlacement({
        board,
        viewport: viewportSize,
        camera,
        kind: 'shape',
        existingCount,
        visibleRect,
      });

      const insert = layerUIForKind(type)?.insert;
      if (!storeBoard || !insert) return;
      const layer =
        insert.createGroup?.(placement, template) ?? insert.create(storeBoard, placement, template);
      addLayer(board.id, layer);
      useArtworkEditorStore.getState().commitCanvas();
    },
    [addLayer, resolveInsertTargetBoard, cancelTextPlacement, viewportSize],
  );

  return { handleSelectElement };
}
