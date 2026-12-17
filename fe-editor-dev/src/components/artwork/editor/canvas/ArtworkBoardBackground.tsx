'use client';

import { memo, useMemo, useRef } from 'react';
import { Rect } from 'react-konva';
import type Konva from 'konva';

import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { findTopLevelLockedLayerAtPoint } from '@makeit-pod/core/artwork/queries/hitTest';
import { resolveBoardBackgroundFillProps } from '@/lib/artwork/transparencyPattern';
import { ARTWORK_BOARD_BACKGROUND_NODE_NAME } from '@/lib/artwork/objectThumbnail';
import { distortDragState } from '@/lib/artwork/warpText/distort/distortDragState';
import { circleDragState } from '@/lib/artwork/warpText/circle/circleDragState';
import { waveDragState } from '@/lib/artwork/warpText/wave/waveDragState';
import { wrapDragState } from '@/lib/artwork/warpText/wrap/wrapDragState';
import { scaleHandleCanvas } from '@/components/artwork/editor/chrome/canvasUtils';
import { useRafBatchedCallback } from '@/hooks/useRafBatchedCallback';
import { useThemeTokenColor } from '@/hooks/useThemeTokenColor';
import { useLayerHoverSync } from '@/hooks/artwork/editor/useLayerHoverSync';
import { artworkLayerSet } from '@/lib/artwork/layerSet';

type ArtworkBoardBackgroundProps = {
  board: ArtworkLayoutItem;
  isEmpty: boolean;
  isSelected: boolean;
  isTextPlacementActive: boolean;
  zoom: number;
  suppressNextBoardClickRef: React.MutableRefObject<boolean>;
  onSelectBoard: (layoutId: string, shiftKey: boolean) => void;
  onClickBoard: (layoutId: string, shiftKey: boolean) => void;
  onDoubleClickBoard: (layoutId: string) => void;
  onPlaceText: (layoutId: string, x: number, y: number) => void;
  onMoveLayout: (layoutId: string, x: number, y: number) => void;
  /** Fired when this board's drag session ends (after the final move). */
  onBoardDragEnd?: () => void;
  onLockedLayerContextMenu?: (layerId: string, event: Konva.KonvaEventObject<MouseEvent>) => void;
};

/**
 * Konva Rect that serves as the board background + hit area in the single-Stage architecture.
 * Replaces the HTML `<button data-board>` from `ArtworkBoardSurface`.
 *
 * The Rect is a child of a layout `Group` (parent = layout Group, not Layer/Stage), so
 * `event.target.x()` = local relative to the layout Group = board-local.
 */
const ArtworkBoardBackground = memo(function ArtworkBoardBackground({
  board,
  isEmpty,
  isSelected,
  isTextPlacementActive,
  zoom,
  suppressNextBoardClickRef,
  onSelectBoard,
  onClickBoard,
  onDoubleClickBoard,
  onPlaceText,
  onMoveLayout,
  onBoardDragEnd,
  onLockedLayerContextMenu,
}: ArtworkBoardBackgroundProps) {
  const dragOriginRef = useRef<{ x: number; y: number } | null>(null);

  // Use hook for two-way hover sync with layer panel
  const bgLayerId = String(board.id);
  const { isHovered, hoverHandlers } = useLayerHoverSync(bgLayerId);

  // rAF-batch onMoveLayout so multiple dragmove ticks in a single frame
  // coalesce into one store write. Flush on dragEnd before commit.
  const { schedule: scheduleMoveLayout, flush: flushMoveLayout } = useRafBatchedCallback(
    (layoutId: string, x: number, y: number) => onMoveLayout(layoutId, x, y),
  );

  const fillProps = useMemo(
    () => resolveBoardBackgroundFillProps(board.background, board.width, board.height, zoom),
    [board.background, board.width, board.height, zoom],
  );
  const isDraggable = isEmpty && !isTextPlacementActive && !board.locked;

  const defaultStroke = useThemeTokenColor('--border-neutral-light', '#e4e4e7');
  const infoStroke = useThemeTokenColor('--content-info-default', '#1188ff');

  const strokeColor =
    board?.hidden || isSelected ? undefined : isHovered ? infoStroke : defaultStroke;

  const strokeWidth = useMemo(() => scaleHandleCanvas(1, zoom), [zoom]);

  const getBoardLocalPointer = (
    event: Konva.KonvaEventObject<MouseEvent>,
  ): { x: number; y: number } | null => {
    const stage = event.target.getStage();
    const pointer = stage?.getPointerPosition();
    if (!stage || !pointer) return null;
    // Konva getPointerPosition() returns viewport-local coords (before Stage transform).
    // Convert to world coords: (pointer - stage.xy) / stage.scale.
    const worldX = (pointer.x - stage.x()) / stage.scaleX();
    const worldY = (pointer.y - stage.y()) / stage.scaleY();
    // Layout Group x = layout.xCoordinate (world coords).
    // Board-local = world - layoutGroup position.
    const layoutGroup = event.target.getParent();
    if (!layoutGroup) return null;
    return {
      x: worldX - layoutGroup.x(),
      y: worldY - layoutGroup.y(),
    };
  };

  const handleMouseDown = (event: Konva.KonvaEventObject<MouseEvent>) => {
    if (isTextPlacementActive && event.evt.button === 0) {
      event.cancelBubble = true;
      const pos = getBoardLocalPointer(event);
      if (pos) {
        suppressNextBoardClickRef.current = true;
        onPlaceText(
          board.id,
          Math.max(0, Math.min(board.width, pos.x)),
          Math.max(0, Math.min(board.height, pos.y)),
        );
      }
      return;
    }
    // Select board on mouse down so board drag starts with the board selected.
    // This also clears any selected layers (setActiveLayoutId clears selectedLayers).
    onSelectBoard(board.id, Boolean(event.evt.shiftKey));
  };

  const handleClick = (event: Konva.KonvaEventObject<MouseEvent>) => {
    // Swallow click after warp drag.
    if (
      distortDragState.justDragged ||
      circleDragState.justDragged ||
      waveDragState.justDragged ||
      wrapDragState.justDragged
    ) {
      distortDragState.justDragged = false;
      circleDragState.justDragged = false;
      waveDragState.justDragged = false;
      wrapDragState.justDragged = false;
      return;
    }
    // Swallow click after layer drag/select — the layer's onSelect already set this
    // so the board background doesn't also fire onClickBoard and deselect the layer.
    if (suppressNextBoardClickRef.current) {
      suppressNextBoardClickRef.current = false;
      return;
    }
    if (isTextPlacementActive || isEmpty) return;
    // onClickBoard handles shift-toggle and multi-select narrowing.
    onClickBoard(board.id, Boolean(event.evt.shiftKey));
  };

  const handleDblClick = (event: Konva.KonvaEventObject<MouseEvent>) => {
    event.cancelBubble = true;
    onDoubleClickBoard(board.id);
  };

  const handleContextMenu = (event: Konva.KonvaEventObject<MouseEvent>) => {
    event.evt.preventDefault();
    const boardPoint = event.target.getRelativePointerPosition();
    const lockedLayer =
      boardPoint && onLockedLayerContextMenu
        ? findTopLevelLockedLayerAtPoint(artworkLayerSet, board, boardPoint)
        : null;
    if (lockedLayer) {
      onLockedLayerContextMenu?.(lockedLayer.id, event);
      return;
    }
    onSelectBoard(board.id, false);
    const stage = event.target.getStage();
    const pointer = stage?.getPointerPosition();
    const container = stage?.container();
    if (!stage || !pointer || !container) return;
    // getPointerPosition() is viewport-local; container rect is viewport-relative.
    // So clientX = rect.left + pointer.x, clientY = rect.top + pointer.y.
    const rect = container.getBoundingClientRect();
    const clientX = rect.left + pointer.x;
    const clientY = rect.top + pointer.y;
    requestAnimationFrame(() =>
      window.dispatchEvent(
        new CustomEvent('artwork-layout-context-menu', {
          detail: { x: clientX, y: clientY },
        }),
      ),
    );
  };

  const handleDragStart = (event: Konva.KonvaEventObject<DragEvent>) => {
    event.cancelBubble = true;
    dragOriginRef.current = {
      x: board.xCoordinate,
      y: board.yCoordinate,
    };
  };

  const handleDragMove = (event: Konva.KonvaEventObject<DragEvent>) => {
    event.cancelBubble = true;
    if (!dragOriginRef.current) return;
    const node = event.target;
    const newX = dragOriginRef.current.x + node.x();
    const newY = dragOriginRef.current.y + node.y();
    scheduleMoveLayout(board.id, newX, newY);
    // The store update re-renders the layout Group to the new position. Reset the Rect
    // so it stays at the Group origin — Konva drag continues tracking the absolute pointer,
    // so the next dragMove delta is relative to the updated Group position.
    node.x(0);
    node.y(0);
    // Use the committed coordinates (not board.xCoordinate from the stale closure) so the
    // next dragMove delta is measured from the actual new position.
    dragOriginRef.current = { x: newX, y: newY };
  };

  const handleDragEnd = (event: Konva.KonvaEventObject<DragEvent>) => {
    event.cancelBubble = true;
    const node = event.target;
    // Flush any pending rAF-batched moveLayout before the final write so the
    // store sees the last position and commit/undo captures it.
    flushMoveLayout();
    if (dragOriginRef.current) {
      onMoveLayout(
        board.id,
        dragOriginRef.current.x + node.x(),
        dragOriginRef.current.y + node.y(),
      );
      dragOriginRef.current = null;
    }
    // The last onMoveLayout above runs the snap computation (and populates the
    // smart-guide hold state) — clear it so the next drag session starts clean.
    onBoardDragEnd?.();
    // Reset Rect position so it doesn't accumulate (store update will re-render).
    node.x(0);
    node.y(0);
  };

  return (
    <Rect
      x={0}
      y={0}
      name={ARTWORK_BOARD_BACKGROUND_NODE_NAME}
      isEmpty={isEmpty}
      width={board.width}
      height={board.height}
      {...fillProps}
      stroke={strokeColor}
      strokeWidth={strokeWidth}
      draggable={isDraggable}
      hitFunc={(ctx, shape) => {
        // Always register hit on the full rect, even when fill is transparent.
        ctx.beginPath();
        ctx.rect(0, 0, board.width, board.height);
        ctx.closePath();
        ctx.fillStrokeShape(shape);
      }}
      onMouseDown={handleMouseDown}
      onClick={handleClick}
      onDblClick={handleDblClick}
      onContextMenu={handleContextMenu}
      onDragStart={handleDragStart}
      onDragMove={handleDragMove}
      onDragEnd={handleDragEnd}
      onMouseEnter={hoverHandlers.onMouseEnter}
      onMouseLeave={hoverHandlers.onMouseLeave}
      opacity={board.hidden ? 0.3 : 1}
    />
  );
});

ArtworkBoardBackground.displayName = 'ArtworkBoardBackground';

export default ArtworkBoardBackground;
