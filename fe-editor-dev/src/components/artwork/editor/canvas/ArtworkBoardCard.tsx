'use client';

import type React from 'react';
import { memo, useCallback, useRef, useState } from 'react';

import ArtworkBoardTitle from '@/components/artwork/editor/canvas/ArtworkBoardTitle';
import ArtworkBoardEdgeControls from '@/components/artwork/editor/canvas/ArtworkBoardEdgeControls';
import ArtworkBoardEditTextarea from '@/components/artwork/editor/canvas/ArtworkBoardEditTextarea';
import ArtworkBoardSelectionChrome from '@/components/artwork/editor/canvas/ArtworkBoardSelectionChrome';
import ArtworkMeshWarpToolbar from '@/components/artwork/editor/toolbars/text/ArtworkMeshWarpToolbar';

import { useArtworkLayoutDrag } from '@/hooks/artwork/editor/useArtworkLayoutDrag';
import { useArtworkBoardEdges } from '@/hooks/artwork/editor/useArtworkBoardEdges';
import { selectIsCanvasSelectOnly } from '@/hooks/artwork/editor/useSharedLayerPickMode';
import type { BoardSelectEvent } from '@/hooks/artwork/editor/useBoardSelectionActions';
import type { useArtworkTextEditing } from '@/hooks/artwork/editor/useArtworkTextEditing';
import type { useArtworkMeshWarp } from '@/hooks/artwork/editor/useArtworkMeshWarp';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import {
  normalizeTitle,
  useArtworkEditorStore,
  useSettledCameraZoom,
  type ArtworkLayoutDirection,
} from '@/stores/artworkEditorStore';

const NOOP = (): void => {};

type ArtworkBoardCardProps = {
  board: ArtworkLayoutItem;
  isActive: boolean;
  isSelected: boolean;
  blockedDirections: Set<ArtworkLayoutDirection>;
  isEditingTitle: boolean;
  isLayerDragging: boolean;
  viewportCursor: string;
  selectedLayerIds: string[];
  onStartEditTitle: (layoutId: string) => void;
  onRenameTitle: (layoutId: string, name: string) => void;
  onCancelEditTitle: () => void;
  onMoveLayout: (layoutId: string, x: number, y: number) => void;
  onCreateLayout: (layoutId: string, direction: ArtworkLayoutDirection) => void;
  onPreviewLayout: (board: ArtworkLayoutItem, direction: ArtworkLayoutDirection) => void;
  onClearPreviewLayout: () => void;
  onClick: (layoutId: string, event: BoardSelectEvent) => void;
  onSelect: (layoutId: string, event: BoardSelectEvent) => void;
  // From useArtworkCanvasStage (shared single-instance):
  textEditing: ReturnType<typeof useArtworkTextEditing>;
  meshWarp: ReturnType<typeof useArtworkMeshWarp>;
  toolbarRef: React.RefObject<HTMLDivElement | null>;
  isActiveEditingBoard: boolean;
  hideEdgeControls?: boolean;
};

const ArtworkBoardCard = memo((props: ArtworkBoardCardProps) => {
  const {
    board,
    isActive,
    isSelected,
    blockedDirections,
    isEditingTitle,
    isLayerDragging,
    viewportCursor,
    selectedLayerIds,
    onStartEditTitle,
    onRenameTitle,
    onCancelEditTitle,
    onMoveLayout,
    onCreateLayout,
    onPreviewLayout,
    onClearPreviewLayout,
    onClick,
    onSelect,
    textEditing,
    meshWarp,
    toolbarRef,
    isActiveEditingBoard,
    hideEdgeControls = false,
  } = props;

  const zoom = useSettledCameraZoom();
  const isSelectOnly = useArtworkEditorStore(selectIsCanvasSelectOnly);
  const optimisticSelectedLayerId = useArtworkEditorStore((s) => s.optimisticSelectedLayerId);
  const containerRef = useRef<HTMLDivElement>(null);

  const [hoveredButton, setHoveredButton] = useState<ArtworkLayoutDirection | null>(null);
  const hasSelectedLayer = useArtworkEditorStore(
    (s) => isActive && (s.primarySelectedLayerId !== null || s.selectedLayers.length > 0),
  );
  const suppressEdgeControls = isLayerDragging || hasSelectedLayer;
  const edges = useArtworkBoardEdges({
    board,
    zoom,
    containerRef,
    isLayerDragging: suppressEdgeControls,
  });

  const boardTitle = normalizeTitle(board.name, 'Layout #1');
  const isToolCursorActive = viewportCursor !== 'default';

  const selectThisBoard = useCallback(
    (event: BoardSelectEvent) => onSelect(board.id, event),
    [onSelect, board.id],
  );
  const clickThisBoard = useCallback(
    (event: BoardSelectEvent) => onClick(board.id, event),
    [onClick, board.id],
  );
  const moveThisBoard = useCallback(
    (x: number, y: number) => onMoveLayout(board.id, x, y),
    [onMoveLayout, board.id],
  );
  const startEditThisTitle = useCallback(
    () => onStartEditTitle(board.id),
    [onStartEditTitle, board.id],
  );
  const renameThisTitle = useCallback(
    (name: string) => onRenameTitle(board.id, name),
    [onRenameTitle, board.id],
  );

  // Title drag: HTML pointer-based (kept as-is).
  const titleDrag = useArtworkLayoutDrag({
    boardX: board.xCoordinate,
    boardY: board.yCoordinate,
    zoom,
    isDraggable: !board.locked,
    onSelect: selectThisBoard,
    onMoveLayout: moveThisBoard,
  });

  const handleTitleClick = useCallback<React.MouseEventHandler<HTMLDivElement>>(
    (event) => {
      if (titleDrag.didDragRef.current) {
        titleDrag.didDragRef.current = false;
        event.preventDefault();
        event.stopPropagation();
        return;
      }
      clickThisBoard({ shiftKey: event.shiftKey, type: 'click' });
    },
    [clickThisBoard, titleDrag.didDragRef],
  );

  return (
    <div
      ref={containerRef}
      data-board
      className='absolute pointer-events-none'
      style={{
        left: board.xCoordinate - 64,
        top: board.yCoordinate - 64,
        width: board.width + 128,
        height: board.height + 128,
        zIndex: board.zCoordinate,
      }}
    >
      <ArtworkBoardTitle
        title={boardTitle}
        isActive={isActive || isSelected}
        isEditing={isEditingTitle}
        maxWidth={board.width * zoom}
        zoom={zoom}
        cursor={isToolCursorActive ? viewportCursor : 'move'}
        onPointerDown={titleDrag.handlePointerDown}
        onPointerMove={titleDrag.handlePointerMove}
        onPointerUp={titleDrag.handlePointerUp}
        onPointerCancel={titleDrag.handlePointerUp}
        onClick={handleTitleClick}
        onStartEdit={board.locked ? NOOP : startEditThisTitle}
        onCommit={renameThisTitle}
        onCancel={onCancelEditTitle}
      />

      {isSelected && <ArtworkBoardSelectionChrome board={board} zoom={zoom} />}

      {!hideEdgeControls && (
        <ArtworkBoardEdgeControls
          board={board}
          blockedDirections={blockedDirections}
          isActive={isActive}
          isLayerDragging={suppressEdgeControls}
          hoverEdge={edges.hoverEdge}
          isBoardHovered={edges.isBoardHovered}
          hoveredButton={hoveredButton}
          zoom={zoom}
          onHoveredButtonChange={setHoveredButton}
          onCreateLayout={onCreateLayout}
          onPreviewLayout={onPreviewLayout}
          onClearPreviewLayout={onClearPreviewLayout}
        />
      )}

      {isActiveEditingBoard && <ArtworkBoardEditTextarea board={board} editing={textEditing} />}

      {isActiveEditingBoard && !isLayerDragging && !isSelectOnly && (
        <ArtworkMeshWarpToolbar
          board={board}
          meshWarp={meshWarp}
          editingTextLayerId={textEditing.editingTextLayerId}
          toolbarRef={toolbarRef}
          isMultiSelected={selectedLayerIds.length > 1}
          optimisticSelectedLayerId={optimisticSelectedLayerId}
        />
      )}
    </div>
  );
});

ArtworkBoardCard.displayName = 'ArtworkBoardCard';

export default ArtworkBoardCard;
