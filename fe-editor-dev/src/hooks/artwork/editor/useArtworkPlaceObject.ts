'use client';

import { useCallback } from 'react';
import type React from 'react';
import toast from '@/components/system/Toast/Toast';
import { OBJECT_TOAST } from '@/constants/artworkObject.constants';
import { useArtworkObjectLayersPrefetch } from '@/hooks/artwork/editor/useArtworkObjectLayersPrefetch';
import { useArtworkRouteId } from '@/hooks/artwork/editor/useArtworkRouteId';
import { useInvalidateArtworkObjects } from '@/hooks/artwork/useArtworkObjectLibrary';
import { useSingleFlight } from '@/hooks/useSingleFlight';
import { parseServerLayoutId } from '@makeit-pod/core/artwork/serialization/artworkSerialization';
import { scaleObjectChildLinearly } from '@makeit-pod/core/artwork/layers/object/scaleObjectChildrenLinearly';
import {
  resolveBoardFitScale,
  resolveInsertionAnchor,
  resolveLayerStackOffset,
} from '@makeit-pod/core/artwork/insertion/insertionSizing';
import { countPlacedCopies } from '@makeit-pod/core/artwork/commands/placeObject';
import { focusBoardIntoView } from '@/stores/artwork/boardFocus';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { useArtworkEditorActions, useArtworkEditorStore } from '@/stores/artworkEditorStore';
import type { ArtworkObjectItem } from '@/stores/artwork/objectStore';
import {
  useCanvasDragPlacement,
  type CanvasDragStore,
  type CanvasDropTarget,
} from '@/hooks/artwork/editor/useCanvasDragPlacement';
import { artworkTextWarps } from '@/lib/artwork/layerSet';

type UseArtworkPlaceObjectParams = {
  viewportRef: React.RefObject<HTMLElement | null>;
  safeLayoutItems: ArtworkLayoutItem[];
  resolveInsertTargetBoard: () => ArtworkLayoutItem | null;
};

export type ObjectDragStore = CanvasDragStore<ArtworkObjectItem>;

/**
 * `place` needs a saved layout of this artwork. With `persist: false` the
 * layout only scopes the request (nothing is written to it), so an unsaved
 * target board falls back to any saved layout.
 */
function resolveServerLayoutId(boardId: string): number | undefined {
  const { layoutItems } = useArtworkEditorStore.getState();
  return (
    parseServerLayoutId(boardId) ??
    layoutItems.map((item) => parseServerLayoutId(item.id)).find((id) => id !== undefined)
  );
}

export function useArtworkPlaceObject({
  viewportRef,
  safeLayoutItems,
  resolveInsertTargetBoard,
}: UseArtworkPlaceObjectParams) {
  const { placeObjectLayers } = useArtworkEditorActions();
  const artworkId = useArtworkRouteId();
  const invalidateObjects = useInvalidateArtworkObjects();
  // `lastUsedAt` ("Last viewed") changed server-side; only the Manage modal
  // shows it (the panel lists newest first by createdAt).
  const refreshLastUsed = useCallback(
    () => void invalidateObjects(['manage']),
    [invalidateObjects],
  );
  const { prefetch, takeLayers } = useArtworkObjectLayersPrefetch(refreshLastUsed);

  /**
   * Starts fetching on press so a click (placed on release) or a drop finds
   * the layers ready. Any saved layout scopes the request.
   */
  const prefetchObject = useCallback(
    (object: ArtworkObjectItem) => {
      const layoutId = resolveServerLayoutId(resolveInsertTargetBoard()?.id ?? '');
      if (artworkId === null || layoutId === undefined) return;
      prefetch({ objectId: object.serverId, artworkId, layoutId });
    },
    [artworkId, prefetch, resolveInsertTargetBoard],
  );

  /**
   * Gets the object's layers (cached or prefetched when possible), then
   * centers them on `anchor` (board-local).
   * `clampToBoard` keeps click-to-insert inside the board (fit + clamp); drops land as-is.
   */
  const placeObject = useCallback(
    async (
      object: ArtworkObjectItem,
      boardId: string,
      anchor: { x: number; y: number },
      clampToBoard: { width: number; height: number } | null,
    ) => {
      const layoutId = resolveServerLayoutId(boardId);
      if (artworkId === null || layoutId === undefined) {
        toast.danger(OBJECT_TOAST.needsSavedArtwork);
        return;
      }
      try {
        const payload = await takeLayers({
          objectId: object.serverId,
          artworkId,
          layoutId,
        });
        if (payload.layers.length === 0) {
          toast.danger(OBJECT_TOAST.placeFailed);
          return;
        }
        // Click-insert shrinks an oversized object to fit the board (like other
        // presets); children scale linearly with it so the content stays intact.
        const scale = clampToBoard ? resolveBoardFitScale(payload, clampToBoard) : 1;
        const ratio = { sx: scale, sy: scale };
        const layers =
          scale < 1
            ? payload.layers.map((layer) =>
                scaleObjectChildLinearly(artworkTextWarps, layer, ratio),
              )
            : payload.layers;
        const width = payload.width * scale;
        const height = payload.height * scale;
        let x = anchor.x - width / 2;
        let y = anchor.y - height / 2;
        if (clampToBoard) {
          x = Math.min(Math.max(0, clampToBoard.width - width), Math.max(0, x));
          y = Math.min(Math.max(0, clampToBoard.height - height), Math.max(0, y));
        }
        placeObjectLayers(boardId, layers, x, y, width, height, 0, object.serverId);
        // Same as creating a group/object: the commit fits the frame to the
        // rendered content, so the first rotation already pivots on its centre.
        useArtworkEditorStore.getState().commitCanvas();
      } catch (error) {
        console.error('Failed to place artwork object:', error);
        toast.danger(OBJECT_TOAST.placeFailed);
      }
    },
    [artworkId, placeObjectLayers, takeLayers],
  );
  // One placement at a time: a double click or click+drag must not add two copies.
  const place = useSingleFlight(placeObject, undefined);

  const placeAtCenter = useCallback(
    (object: ArtworkObjectItem) => {
      const board = resolveInsertTargetBoard();
      if (!board) return;

      const viewportEl = viewportRef.current;
      if (!viewportEl) return;
      const rect = viewportEl.getBoundingClientRect();
      const viewport = { width: rect.width, height: rect.height };

      const { camera, visibleRect } = focusBoardIntoView(viewport, board);
      const center = resolveInsertionAnchor(board, visibleRect);
      // Cascade like text presets: only copies of THIS library object nudge the
      // next one, so repeating an object steps it while a different object
      // still lands on the board center.
      const storeBoard = useArtworkEditorStore
        .getState()
        .layoutItems.find((item) => item.id === board.id);
      const existingCount = countPlacedCopies(storeBoard?.layers ?? [], object.serverId);
      const nudge = resolveLayerStackOffset(camera.zoom, existingCount);
      const anchor = { x: center.x + nudge, y: center.y + nudge };
      void place(object, board.id, anchor, { width: board.width, height: board.height });
    },
    [place, resolveInsertTargetBoard, viewportRef],
  );

  const handleDrop = useCallback(
    (object: ArtworkObjectItem, target: CanvasDropTarget) => {
      void place(object, target.boardId, { x: target.localX, y: target.localY }, null);
    },
    [place],
  );

  const { dragStore, handlePointerDown } = useCanvasDragPlacement<ArtworkObjectItem>({
    viewportRef,
    safeLayoutItems,
    onDrop: handleDrop,
    onActivate: placeAtCenter,
    onItemPress: prefetchObject,
  });

  return {
    dragStore,
    placeAtCenter,
    handleObjectPointerDown: handlePointerDown,
  };
}
