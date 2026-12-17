'use client';

import { useCallback } from 'react';
import type React from 'react';
import {
  findTopLevelLayerAtPoint,
  findTopLevelLayerHitAtPoint,
} from '@makeit-pod/core/artwork/queries/hitTest';
import { artworkLayerSet, isSelectableArtworkLayer } from '@/lib/artwork/layerSet';
import type { Point } from '@makeit-pod/core/shared/geometry/point';
import { getCachedImage, imageSizeOf, preloadImage } from '@/lib/artwork/imageCache';
import {
  computeInsertionPlacement,
  type InsertionRect,
  type InsertionSize,
} from '@makeit-pod/core/artwork/insertion/insertionSizing';
import type { ArtworkLayoutCamera, ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import type { SelectableArtworkLayer } from '@makeit-pod/core/artwork/layers/types';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import type { ArtworkSmartGuidesApi } from '@/hooks/artwork/editor/useArtworkSmartGuides';
import {
  useCanvasDragPlacement,
  type CanvasDragStore,
  type CanvasDropTarget,
} from '@/hooks/artwork/editor/useCanvasDragPlacement';

export type AssetPresetDragItem = { src: string; name: string };

export type AssetPresetDragStore<T extends AssetPresetDragItem> = CanvasDragStore<T>;

export type DropSmartGuides = Pick<
  ArtworkSmartGuidesApi,
  'computeDropSnapInLayout' | 'clearGuides'
>;

export type AssetInsertParams<T extends AssetPresetDragItem> = {
  board: ArtworkLayoutItem;
  viewport: InsertionSize;
  camera: ArtworkLayoutCamera;
  item: T;
  dropPoint: Point;
  snapPlacement: (placement: InsertionRect) => InsertionRect;
};

export type UseArtworkPlaceAssetPresetParams<
  T extends AssetPresetDragItem,
  L extends SelectableArtworkLayer,
> = {
  kind: 'image' | 'vector';
  viewportRef: React.RefObject<HTMLElement | null>;
  safeLayoutItems: ArtworkLayoutItem[];
  smartGuides: DropSmartGuides;
  resolveInsertTargetBoard: () => ArtworkLayoutItem | null;
  matchesDropLayer: (layer: SelectableArtworkLayer) => layer is L;
  applyToLayer: (boardId: string, layer: L, item: T) => boolean | Promise<boolean>;
  insertLayer: (params: AssetInsertParams<T>) => void | Promise<void>;
};

export function useArtworkPlaceAssetPreset<
  T extends AssetPresetDragItem,
  L extends SelectableArtworkLayer,
>({
  kind,
  viewportRef,
  safeLayoutItems,
  smartGuides,
  resolveInsertTargetBoard,
  matchesDropLayer,
  applyToLayer,
  insertLayer,
}: UseArtworkPlaceAssetPresetParams<T, L>) {
  const { computeDropSnapInLayout, clearGuides } = smartGuides;

  const snapPlacement = useCallback(
    (board: ArtworkLayoutItem, placement: InsertionRect): InsertionRect => {
      const layers = (board.layers ?? []).filter(isSelectableArtworkLayer);
      const snapped = computeDropSnapInLayout(placement, board, layers);
      return { ...placement, x: snapped.x, y: snapped.y };
    },
    [computeDropSnapInLayout],
  );

  const placementFor = useCallback(
    (board: ArtworkLayoutItem, point: Point | null, item: T): InsertionRect | null => {
      const viewportEl = viewportRef.current;
      if (!viewportEl) return null;
      const rect = viewportEl.getBoundingClientRect();
      return computeInsertionPlacement({
        board,
        viewport: { width: rect.width, height: rect.height },
        camera: useArtworkEditorStore.getState().camera,
        intrinsic: imageSizeOf(getCachedImage(item.src)),
        kind,
        dropPoint: point,
      });
    },
    [viewportRef, kind],
  );

  const resolvePlacement = useCallback(
    (board: ArtworkLayoutItem, point: Point, item: T): InsertionRect | null => {
      const placement = placementFor(board, point, item);
      return placement ? snapPlacement(board, placement) : null;
    },
    [placementFor, snapPlacement],
  );

  const resolvePreviewSize = useCallback(
    (item: T): InsertionSize | null => {
      const board = resolveInsertTargetBoard();
      const placement = board ? placementFor(board, null, item) : null;
      if (!placement) return null;
      const zoom = useArtworkEditorStore.getState().camera.zoom;
      return { width: placement.width * zoom, height: placement.height * zoom };
    },
    [placementFor, resolveInsertTargetBoard],
  );

  const resolveDropLayer = useCallback(
    (board: ArtworkLayoutItem, point: Point) =>
      findTopLevelLayerHitAtPoint(artworkLayerSet, board, point, matchesDropLayer),
    [matchesDropLayer],
  );

  const handleDrop = useCallback(
    async (item: T, target: CanvasDropTarget) => {
      const board = safeLayoutItems.find((b) => b.id === target.boardId);
      const viewportEl = viewportRef.current;
      if (!board || !viewportEl) return;
      const dropPoint = { x: target.localX, y: target.localY };

      if (target.layer) {
        const layer = findTopLevelLayerAtPoint(artworkLayerSet, board, dropPoint, matchesDropLayer);
        if (!layer || !(await applyToLayer(board.id, layer, item))) return;
        const store = useArtworkEditorStore.getState();
        store.commitCanvas();
        store.selectLayer(board.id, layer.id, kind);
        return;
      }

      const rect = viewportEl.getBoundingClientRect();
      await insertLayer({
        board,
        viewport: { width: rect.width, height: rect.height },
        camera: useArtworkEditorStore.getState().camera,
        item,
        dropPoint,
        snapPlacement: (placement) => {
          const snapped = snapPlacement(board, placement);
          clearGuides();
          return snapped;
        },
      });
    },
    [
      safeLayoutItems,
      viewportRef,
      kind,
      matchesDropLayer,
      applyToLayer,
      insertLayer,
      snapPlacement,
      clearGuides,
    ],
  );

  return useCanvasDragPlacement<T>({
    viewportRef,
    safeLayoutItems,
    onDrop: handleDrop,
    onItemPress: (item) => preloadImage(item.src),
    onPlacementCleared: clearGuides,
    resolvePreviewSize,
    resolveDropLayer,
    resolvePlacement,
  });
}
