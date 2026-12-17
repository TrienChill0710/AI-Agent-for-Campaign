import type Konva from 'konva';
import { useCallback } from 'react';
import { commitCrossLayoutDragEnd } from '@/lib/artwork/commitCrossLayoutDragEnd';
import {
  isInDragOverlay,
  getBoardOrigin,
  syncNodeDragOverlay,
} from '@/lib/artwork/dragOverlayUtils';
import { invertAncestorTransform } from '@makeit-pod/core/artwork/engines/scene/worldTransform';
import { findNodeContext } from '@makeit-pod/core/artwork/engines/scene/tree';
import { isSelectableArtworkLayer } from '@/lib/artwork/layerSet';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';

type UseDefaultLayerDragParams = {
  layoutId: string;
  layerId: string;
  layerX: number;
  layerY: number;
  width: number;
  height: number;
  isSelected: boolean;
  onDragStart?: (layerId: string, isSelected: boolean) => void;
  onDragEndSelect?: (layerId: string) => void;
  onDragStateChange?: (isDragging: boolean) => void;
  onLayerDragMove?: (layerId: string, effectiveX: number, effectiveY: number) => void;
  onSnapDragMove?: (
    layerId: string,
    x: number,
    y: number,
    frame?: { x: number; y: number; width: number; height: number },
  ) => { x: number; y: number } | null;
  onSelect: (isShift: boolean) => void;
};

export function useDefaultLayerDrag({
  layoutId,
  layerId,
  layerX,
  layerY,
  width,
  height,
  isSelected,
  onDragStart,
  onDragEndSelect,
  onDragStateChange,
  onLayerDragMove,
  onSnapDragMove,
  onSelect,
}: UseDefaultLayerDragParams) {
  const handleDragStart = useCallback(
    (event: Konva.KonvaEventObject<DragEvent>) => {
      event.cancelBubble = true;
      onDragStart?.(layerId, isSelected);
    },
    [isSelected, layerId, onDragStart],
  );

  const handleDragMove = useCallback(
    (event: Konva.KonvaEventObject<DragEvent>) => {
      // Compute board-local origin for the drag.
      let rawX = event.target.x();
      let rawY = event.target.y();
      const inOverlay = isInDragOverlay(event.target);
      if (inOverlay) {
        const origin = getBoardOrigin(layoutId);
        rawX -= origin.x;
        rawY -= origin.y;
      }
      let newX = Math.round(rawX - width / 2);
      let newY = Math.round(rawY - height / 2);

      // Determine if this is a nested layer (group child). Snap is only
      // meaningful for top-level layers; nested children use group-local
      // coordinates where board edges do not apply.
      const selectableLayers = (
        useArtworkEditorStore.getState().layoutItems.find((item) => item.id === layoutId)?.layers ??
        []
      ).filter(isSelectableArtworkLayer);
      const context = findNodeContext(selectableLayers, layerId);
      const isNested = (context?.ancestors.length ?? 0) > 0 && !inOverlay;

      let snapped: { x: number; y: number } | null = null;
      if (onSnapDragMove && !isNested) {
        snapped = onSnapDragMove(layerId, newX, newY, { x: newX, y: newY, width, height });
        // onSnapDragMove side-effects guide state even when not snapped.
        if (snapped) {
          newX = snapped.x;
          newY = snapped.y;
          // Imperatively snap the node so the visual follows the guide.
          if (inOverlay) {
            const origin = getBoardOrigin(layoutId);
            event.target.position({
              x: newX + width / 2 + origin.x,
              y: newY + height / 2 + origin.y,
            });
          } else {
            event.target.position({ x: newX + width / 2, y: newY + height / 2 });
          }
        }
      }

      // Cross-layout float (kept in sync every tick): lift the node into the
      // always-on-top drag overlay — and drop the board clip — while a majority
      // of the layer has left its source board, so it renders fully above the
      // boards instead of being clipped to the source board.
      syncNodeDragOverlay(event.target, layoutId, { x: newX, y: newY, width, height }, !isNested);

      if (onLayerDragMove) onLayerDragMove(layerId, newX, newY);
    },
    [width, height, layerId, layoutId, onLayerDragMove, onSnapDragMove],
  );

  const handleDragEnd = useCallback(
    (event: Konva.KonvaEventObject<DragEvent>) => {
      event.cancelBubble = true;
      onDragStateChange?.(false);

      const inOverlay = isInDragOverlay(event.target);
      let rawX = event.target.x();
      let rawY = event.target.y();
      if (inOverlay) {
        const origin = getBoardOrigin(layoutId);
        rawX -= origin.x;
        rawY -= origin.y;
      }
      let newX = Math.round(rawX - width / 2);
      let newY = Math.round(rawY - height / 2);

      // Apply snap on drop for top-level layers so the committed position
      // matches the visual guides shown during drag.
      const selectableLayersForSnap = (
        useArtworkEditorStore.getState().layoutItems.find((item) => item.id === layoutId)?.layers ??
        []
      ).filter(isSelectableArtworkLayer);
      const snapContext = findNodeContext(selectableLayersForSnap, layerId);
      const isNestedForSnap = (snapContext?.ancestors.length ?? 0) > 0 && !inOverlay;
      if (onSnapDragMove && !isNestedForSnap) {
        const snapped = onSnapDragMove(layerId, newX, newY, { x: newX, y: newY, width, height });
        if (snapped) {
          newX = snapped.x;
          newY = snapped.y;
        }
      }
      // A nested layer is dragged inside its group's Konva frame, so the node
      // position already IS the stored group-local coord — only a node lifted
      // into the drag overlay reports board-local coords that still need the
      // ancestor transform inverted. Cross-layout drop resolution is skipped
      // either way (a nested layer cannot hop layouts).
      const selectableLayers = (
        useArtworkEditorStore.getState().layoutItems.find((item) => item.id === layoutId)?.layers ??
        []
      ).filter(isSelectableArtworkLayer);
      const context = findNodeContext(selectableLayers, layerId);
      const isNested = (context?.ancestors.length ?? 0) > 0;
      const local =
        isNested && context && inOverlay
          ? invertAncestorTransform(context.ancestors, { x: newX, y: newY })
          : { x: newX, y: newY };
      const { handled } = commitCrossLayoutDragEnd(event, {
        sourceLayoutId: layoutId,
        layerId,
        newX: local.x,
        newY: local.y,
        layerWidth: width,
        layerHeight: height,
        prevX: layerX,
        prevY: layerY,
        coordinateOrigin: 'center',
        activeLayoutId: layoutId,
        skipCrossLayout: isNested,
        skipRestoreToBoard: isNested,
      });

      if (onDragEndSelect) {
        onDragEndSelect(layerId);
      } else if (!handled) {
        onSelect(false);
      }
    },
    [
      layoutId,
      layerId,
      layerX,
      layerY,
      width,
      height,
      onSelect,
      onDragEndSelect,
      onDragStateChange,
      onSnapDragMove,
    ],
  );

  return { handleDragStart, handleDragMove, handleDragEnd };
}
