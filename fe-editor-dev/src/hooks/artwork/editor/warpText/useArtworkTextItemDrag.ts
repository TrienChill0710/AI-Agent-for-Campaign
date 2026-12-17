'use client';

import type Konva from 'konva';
import { useCallback, useRef, type RefObject } from 'react';

import { distortDragState } from '@/lib/artwork/warpText/distort/distortDragState';
import { waveDragState } from '@/lib/artwork/warpText/wave/waveDragState';
import { wrapDragState } from '@/lib/artwork/warpText/wrap/wrapDragState';
import type { ArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/schema';
import type { SelectableArtworkLayer } from '@makeit-pod/core/artwork/layers/types';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import { findLayoutContainingLayer } from '@/hooks/artwork/editor/useArtworkActiveLayout';
import { findNode, findNodeContext } from '@makeit-pod/core/artwork/engines/scene/tree';
import {
  applyAncestorTransform,
  invertAncestorTransform,
} from '@makeit-pod/core/artwork/engines/scene/worldTransform';
import { isSelectableArtworkLayer } from '@/lib/artwork/layerSet';
import {
  isInDragOverlay,
  getBoardOrigin,
  syncNodeDragOverlay,
  moveNodeBackToBoard,
} from '@/lib/artwork/dragOverlayUtils';
import { setLayerGroupDragActive } from '@/components/artwork/editor/layers/text/artworkTextWarpHelpers';

type Params = {
  layer: ArtworkTextLayer;
  layerId: string;
  layoutId: string;
  isSelected: boolean;
  groupRef: RefObject<Konva.Group | null>;
  // Frame geometry the coordinate math depends on.
  frameWidth: number;
  frameHeight: number;
  frameX: number;
  frameY: number;
  padLeft: number;
  padTop: number;
  frameShiftX: number;
  frameShiftY: number;
  // Callbacks bubbled up to the board.
  onSelect: (layerId: string, isShift: boolean) => void;
  onMove: (
    layerId: string,
    x: number,
    y: number,
  ) => { layoutId: string; x: number; y: number } | null;
  onLayerDragMove?: (layerId: string, effectiveX: number, effectiveY: number) => void;
  onSnapDragMove?: (
    layerId: string,
    x: number,
    y: number,
    frame?: { x: number; y: number; width: number; height: number },
  ) => { x: number; y: number } | null;
  onDragStart?: (layerId: string, isSelected: boolean) => void;
  onDragCommit?: (
    layerId: string,
    draggedMove?: { layoutId: string; x: number; y: number; isText: boolean },
  ) => void;
  /** Fires on drag end if the layer wasn't selected when the drag began — the parent commits
   * the selection to the store HERE (not on drag start) so the store update + property-panel
   * mount can't block the first drag-move frame and cause a stutter. */
  onDragEndSelect?: (layerId: string) => void;
};

/**
 * Drag handling for a text canvas item's Konva Group: the center↔board-local coordinate
 * conversion (which subtracts the mesh frame-shift so the stored coords stay anchored to the
 * un-warped origin), plus the dance that cancels the Group drag when a mesh warp handle is being
 * dragged. Extracted from ArtworkTextCanvasItem so the coordinate formula lives in one place.
 *
 * The Group's local center is `frame origin + half the frame size`; the effective stored coord
 * backs that out (`center - halfFrame + padding - frameShift`). handleDragEnd restores the visual
 * position (not the store) when a handle drag pre-empted the Group drag via stopDrag().
 */
export function useArtworkTextItemDrag({
  layer,
  layerId,
  layoutId,
  isSelected,
  groupRef,
  frameWidth,
  frameHeight,
  frameX,
  frameY,
  padLeft,
  padTop,
  frameShiftX,
  frameShiftY,
  // onSelect,
  onMove,
  onLayerDragMove,
  onSnapDragMove,
  onDragStart: onDragStartProp,
  onDragCommit,
  onDragEndSelect,
}: Params) {
  const dragOriginRef = useRef<{ x: number; y: number; wasSelected: boolean } | null>(null);
  const ancestorsRef = useRef<SelectableArtworkLayer[] | null>(null);

  const resolveAncestors = useCallback((): SelectableArtworkLayer[] => {
    if (ancestorsRef.current) return ancestorsRef.current;
    const layout = useArtworkEditorStore.getState().layoutItems.find((l) => l.id === layoutId);
    const context = layout
      ? findNodeContext((layout.layers ?? []).filter(isSelectableArtworkLayer), layerId)
      : null;
    ancestorsRef.current = context?.ancestors ?? [];
    return ancestorsRef.current;
  }, [layoutId, layerId]);

  const toBoardLocal = (centerX: number, centerY: number) => {
    let cx = centerX;
    let cy = centerY;
    if (isInDragOverlay(groupRef.current)) {
      const origin = getBoardOrigin(layoutId);
      cx -= origin.x;
      cy -= origin.y;
    } else {
      const ancestors = resolveAncestors();
      if (ancestors.length > 0) {
        const boardCenter = applyAncestorTransform(ancestors, { x: cx, y: cy });
        cx = boardCenter.x;
        cy = boardCenter.y;
      }
    }
    return {
      x: cx - frameWidth / 2 + padLeft - frameShiftX,
      y: cy - frameHeight / 2 + padTop - frameShiftY,
    };
  };

  // Board-local content coords → visual frame rect (board-local).
  const toFrame = (x: number, y: number) => ({
    x: x - padLeft + frameShiftX,
    y: y - padTop + frameShiftY,
    width: frameWidth,
    height: frameHeight,
  });

  const handleDragStart = (event: Konva.KonvaEventObject<DragEvent>) => {
    event.cancelBubble = true;
    ancestorsRef.current = null;
    if (distortDragState.active || waveDragState.active || wrapDragState.active) {
      event.target.stopDrag();
      return;
    }
    // Snapshot the origin + pre-drag selection WITHOUT committing the selection yet. The
    // store update + property-panel mount on drag start would block the first drag-move
    // frame (stutter). The parent shows the blue frame optimistically; the store selection
    // is committed on drag end (onDragEndSelect). `wasSelected` is captured here because the
    // optimistic frame flips `isSelected` to true before drag end.
    dragOriginRef.current = {
      x: layer.xCoordinate,
      y: layer.yCoordinate,
      wasSelected: isSelected,
    };
    setLayerGroupDragActive(true);
    onDragStartProp?.(layerId, isSelected);
  };

  const handleGroupDragMove = (event: Konva.KonvaEventObject<DragEvent>) => {
    if (!groupRef.current || event.target !== groupRef.current) return;
    const { x: effectiveX, y: effectiveY } = toBoardLocal(
      groupRef.current.x(),
      groupRef.current.y(),
    );
    let finalX = effectiveX;
    let finalY = effectiveY;
    if (onSnapDragMove) {
      const snapped = onSnapDragMove(
        layerId,
        effectiveX,
        effectiveY,
        toFrame(effectiveX, effectiveY),
      );
      if (snapped) {
        finalX = snapped.x;
        finalY = snapped.y;
        // Imperatively snap the visual node so it follows the guide during drag.
        const snappedCenterBoard = {
          x: snapped.x + frameWidth / 2 - padLeft + frameShiftX,
          y: snapped.y + frameHeight / 2 - padTop + frameShiftY,
        };
        const inOverlay = isInDragOverlay(groupRef.current);
        let nodeCenter: { x: number; y: number };
        if (inOverlay) {
          const origin = getBoardOrigin(layoutId);
          nodeCenter = { x: snappedCenterBoard.x + origin.x, y: snappedCenterBoard.y + origin.y };
        } else {
          const ancestors = resolveAncestors();
          nodeCenter =
            ancestors.length > 0
              ? invertAncestorTransform(ancestors, snappedCenterBoard)
              : snappedCenterBoard;
        }
        groupRef.current.position(nodeCenter);
      }
    }

    // Cross-layout float (kept in sync every tick): lift the node into the
    // always-on-top drag overlay — and drop the board clip — while a majority
    // of the visual frame has left its source board, so the text renders fully
    // above the boards. Group children use group-local coords and never float.
    syncNodeDragOverlay(
      groupRef.current,
      layoutId,
      toFrame(effectiveX, effectiveY),
      resolveAncestors().length === 0,
    );

    if (onLayerDragMove) onLayerDragMove(layerId, finalX, finalY);
  };

  const handleDragEnd = (event: Konva.KonvaEventObject<DragEvent>) => {
    event.cancelBubble = true;
    event.evt.stopPropagation();
    if (groupRef.current && event.target !== groupRef.current) return;

    setLayerGroupDragActive(false);
    ancestorsRef.current = null;

    if (distortDragState.active || waveDragState.active || wrapDragState.active) {
      if (groupRef.current) {
        groupRef.current.x(frameX + frameWidth / 2);
        groupRef.current.y(frameY + frameHeight / 2);
        groupRef.current.getLayer()?.batchDraw();
      }
      dragOriginRef.current = null;
      return;
    }

    let { x, y } = toBoardLocal(event.target.x(), event.target.y());
    if (onSnapDragMove) {
      const snapped = onSnapDragMove(layerId, x, y, toFrame(x, y));
      if (snapped) {
        x = snapped.x;
        y = snapped.y;
      }
    }
    const resolved = onMove(layerId, x, y);
    const committedLayout = resolved
      ? findLayoutContainingLayer(useArtworkEditorStore.getState().layoutItems, layerId)
      : undefined;
    const committed = committedLayout
      ? findNode((committedLayout.layers ?? []).filter(isSelectableArtworkLayer), layerId)
      : null;
    if (committed && resolved && committedLayout) {
      const restoreX = resolved.x + frameWidth / 2 - padLeft + frameShiftX;
      const restoreY = resolved.y + frameHeight / 2 - padTop + frameShiftY;
      const isNested =
        (findNodeContext((committedLayout.layers ?? []).filter(isSelectableArtworkLayer), layerId)
          ?.ancestors.length ?? 0) > 0;
      if (isInDragOverlay(event.target)) {
        if (isNested) {
          event.target.position({
            x: restoreX + committedLayout.xCoordinate,
            y: restoreY + committedLayout.yCoordinate,
          });
        } else if (committedLayout.id === layoutId) {
          moveNodeBackToBoard(event.target, layoutId);
          event.target.position({ x: restoreX, y: restoreY });
        } else {
          event.target.position({
            x: restoreX + committedLayout.xCoordinate,
            y: restoreY + committedLayout.yCoordinate,
          });
        }
      } else {
        event.target.position({ x: restoreX, y: restoreY });
      }
    }
    const wasSelected = dragOriginRef.current?.wasSelected ?? true;
    dragOriginRef.current = null;
    onDragCommit?.(layerId, resolved ? { ...resolved, isText: true } : undefined);
    if (!wasSelected) onDragEndSelect?.(layerId);
  };

  return { handleDragStart, handleGroupDragMove, handleDragEnd };
}
