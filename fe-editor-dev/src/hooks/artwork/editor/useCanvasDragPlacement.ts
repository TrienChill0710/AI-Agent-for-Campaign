'use client';

import { useCallback, useEffect, useMemo, useRef, useSyncExternalStore } from 'react';
import type React from 'react';
import type { LayerHit } from '@makeit-pod/core/artwork/queries/hitTest';
import type { Point } from '@makeit-pod/core/shared/geometry/point';
import type {
  InsertionRect,
  InsertionSize,
} from '@makeit-pod/core/artwork/insertion/insertionSizing';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';

export type CanvasDropTarget = {
  boardId: string;
  localX: number;
  localY: number;
  layer: LayerHit | null;
  placement: InsertionRect | null;
};

export type CanvasDragState<T> = {
  item: T;
  clientX: number;
  clientY: number;
  target: CanvasDropTarget | null;
  previewSize: InsertionSize | null;
};

export type CanvasDragStore<T> = {
  subscribe: (listener: () => void) => () => void;
  getSnapshot: () => CanvasDragState<T> | null;
};

export function useCanvasDragState<T>(store: CanvasDragStore<T>): CanvasDragState<T> | null {
  return useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
}

type UseCanvasDragPlacementParams<T> = {
  viewportRef: React.RefObject<HTMLElement | null>;
  safeLayoutItems: ArtworkLayoutItem[];
  onDrop: (item: T, target: CanvasDropTarget) => void;
  onActivate?: (item: T) => void;
  resolveDropLayer?: (board: ArtworkLayoutItem, point: Point) => LayerHit | null;
  resolvePlacement?: (board: ArtworkLayoutItem, point: Point, item: T) => InsertionRect | null;
  resolvePreviewSize?: (item: T) => InsertionSize | null;
  onItemPress?: (item: T) => void;
  onPlacementCleared?: () => void;
  dropPointOffsetY?: number;
};

const DRAG_THRESHOLD_PX = 4;

export function findBoardAtClientPoint(
  boards: ArtworkLayoutItem[],
  clientX: number,
  clientY: number,
  rect: Pick<DOMRect, 'left' | 'top'>,
): { board: ArtworkLayoutItem; localX: number; localY: number } | null {
  const cam = useArtworkEditorStore.getState().camera;
  const worldX = (clientX - rect.left - cam.x) / cam.zoom;
  const worldY = (clientY - rect.top - cam.y) / cam.zoom;
  for (const board of boards) {
    const localX = worldX - board.xCoordinate;
    const localY = worldY - board.yCoordinate;
    if (localX >= 0 && localY >= 0 && localX <= board.width && localY <= board.height) {
      return { board, localX, localY };
    }
  }
  return null;
}

export function useCanvasDragPlacement<T>({
  viewportRef,
  safeLayoutItems,
  onDrop,
  onActivate,
  resolveDropLayer,
  resolvePlacement,
  resolvePreviewSize,
  onItemPress,
  onPlacementCleared,
  dropPointOffsetY = 52,
}: UseCanvasDragPlacementParams<T>) {
  const dragStateRef = useRef<CanvasDragState<T> | null>(null);
  const listenersRef = useRef(new Set<() => void>());
  const cleanupRef = useRef<(() => void) | null>(null);

  const setDragState = useCallback((next: CanvasDragState<T> | null) => {
    dragStateRef.current = next;
    for (const listener of listenersRef.current) listener();
  }, []);

  const dragStore = useMemo<CanvasDragStore<T>>(
    () => ({
      subscribe: (listener) => {
        listenersRef.current.add(listener);
        return () => listenersRef.current.delete(listener);
      },
      getSnapshot: () => dragStateRef.current,
    }),
    [],
  );

  const resolveDropTarget = useCallback(
    (item: T, clientX: number, clientY: number, rect: DOMRect): CanvasDropTarget | null => {
      const hit = findBoardAtClientPoint(safeLayoutItems, clientX, clientY, rect);
      if (!hit) return null;
      const { board, localX, localY } = hit;
      const point = { x: localX, y: localY };
      const layer = resolveDropLayer?.(board, point) ?? null;
      const placement = layer ? null : (resolvePlacement?.(board, point, item) ?? null);
      return { boardId: board.id, localX, localY, layer, placement };
    },
    [safeLayoutItems, resolveDropLayer, resolvePlacement],
  );

  const handlePointerDown = useCallback(
    (item: T, event: React.PointerEvent<HTMLElement>) => {
      if (event.button !== 0) return;
      onItemPress?.(item);
      const startX = event.clientX;
      const startY = event.clientY;
      const viewportRect = viewportRef.current?.getBoundingClientRect() ?? null;
      let dragging = false;

      const onMove = (moveEvent: PointerEvent) => {
        if (!dragging) {
          if (
            Math.hypot(moveEvent.clientX - startX, moveEvent.clientY - startY) < DRAG_THRESHOLD_PX
          )
            return;
          dragging = true;
        }
        const pointX = moveEvent.clientX;
        const pointY = moveEvent.clientY - dropPointOffsetY;
        const target = viewportRect ? resolveDropTarget(item, pointX, pointY, viewportRect) : null;
        if (!target?.placement) onPlacementCleared?.();
        const previewSize = target ? null : (resolvePreviewSize?.(item) ?? null);
        setDragState({ item, clientX: pointX, clientY: pointY, target, previewSize });
      };

      const preventNative = (nativeEvent: Event) => nativeEvent.preventDefault();

      const cleanup = () => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onCancel);
        window.removeEventListener('dragstart', preventNative);
        window.removeEventListener('selectstart', preventNative);
        cleanupRef.current = null;
      };

      const onUp = (upEvent: PointerEvent) => {
        cleanup();
        setDragState(null);
        if (!dragging) {
          onActivate?.(item);
          return;
        }
        const target = viewportRect
          ? resolveDropTarget(
              item,
              upEvent.clientX,
              upEvent.clientY - dropPointOffsetY,
              viewportRect,
            )
          : null;
        onPlacementCleared?.();
        if (target) onDrop(item, target);
      };

      const onCancel = () => {
        cleanup();
        setDragState(null);
        onPlacementCleared?.();
      };

      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onCancel);
      window.addEventListener('dragstart', preventNative);
      window.addEventListener('selectstart', preventNative);
      cleanupRef.current = cleanup;
    },
    [
      viewportRef,
      resolveDropTarget,
      onDrop,
      onActivate,
      onItemPress,
      onPlacementCleared,
      resolvePreviewSize,
      dropPointOffsetY,
      setDragState,
    ],
  );

  useEffect(() => () => cleanupRef.current?.(), []);

  return { dragStore, handlePointerDown };
}
