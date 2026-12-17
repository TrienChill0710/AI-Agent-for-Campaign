import type Konva from 'konva';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import {
  resolveCrossLayoutDrop,
  resolveLayerCrossLayoutDrop,
} from '@/lib/artwork/resolveDragTargetLayout';
import { isSelectableArtworkLayer } from '@/lib/artwork/layerSet';
import { isInDragOverlay, moveNodeBackToBoard } from '@/lib/artwork/dragOverlayUtils';

type CoordinateOrigin = 'top-left' | 'center';

type CommitOptions = {
  /** Layout id của layout nguồn (nơi layer đang nằm trước khi drag). */
  sourceLayoutId: string;
  /** Layer id. */
  layerId: string;
  /** Vị trí mới (board-local) tính từ drag event, đã round. */
  newX: number;
  newY: number;
  /** Kích thước layer (board-local). */
  layerWidth: number;
  layerHeight: number;
  /** Vị trí cũ trước khi drag (board-local, top-left). */
  prevX: number;
  prevY: number;
  /**
   * Cách Konva group lưu position. 'center' = position = top-left + size/2
   * (Image/Crossword/StarMap). 'top-left' = position = top-left (Object).
   */
  coordinateOrigin: CoordinateOrigin;
  /** Layout id ưu tiên khi drop vào overlap (tie-break). */
  activeLayoutId?: string;
  /**
   * Bỏ qua cross-layout resolve (nested layer trong group đang edit). Khi true
   * chỉ commit bounds mới trong cùng layout, không bao giờ outOfBounds.
   */
  skipCrossLayout?: boolean;
  skipRestoreToBoard?: boolean;
  skipCommit?: boolean;
};

/**
 * Commit logic chung cho drag-end của một canvas item: resolve cross-layout
 * drop, revert về vị trí cũ khi drop ra ngoài mọi layout, hoặc commit bounds
 * mới trong cùng layout. Trả về kết quả resolve để caller có thể thực hiện các
 * thao tác phụ (sync selection, gọi onDragCommit...).
 */
export function commitCrossLayoutDragEnd(
  event: Konva.KonvaEventObject<DragEvent>,
  options: CommitOptions,
): {
  handled: boolean;
  outOfBounds: boolean;
  resolvedMove?: { layoutId: string; x: number; y: number; isText: boolean };
} {
  const {
    sourceLayoutId,
    layerId,
    newX,
    newY,
    layerWidth,
    layerHeight,
    prevX,
    prevY,
    coordinateOrigin,
    activeLayoutId,
    skipCrossLayout,
    skipRestoreToBoard,
    skipCommit,
  } = options;

  const store = useArtworkEditorStore.getState();
  const sourceLayout = store.layoutItems.find((l) => l.id === sourceLayoutId);
  if (!sourceLayout) return { handled: false, outOfBounds: false };

  const layer = sourceLayout.layers?.filter(isSelectableArtworkLayer).find((l) => l.id === layerId);
  const isText = !!layer && (layer as { type?: string }).type === 'TEXT';
  const resolvedMove = skipCommit ? { layoutId: sourceLayout.id, x: 0, y: 0, isText } : undefined;

  const { handled, outOfBounds, clampedBoardLocalX, clampedBoardLocalY } = skipCrossLayout
    ? {
        handled: false,
        outOfBounds: false,
        clampedBoardLocalX: newX,
        clampedBoardLocalY: newY,
      }
    : layer
      ? resolveLayerCrossLayoutDrop(layer, newX, newY, sourceLayout, store.layoutItems, {
          activeLayoutId,
        })
      : resolveCrossLayoutDrop(
          layerId,
          newX,
          newY,
          sourceLayout,
          store.layoutItems,
          { activeLayoutId },
          { width: layerWidth, height: layerHeight },
        );

  if (handled) {
    if (!skipCommit) useArtworkEditorStore.getState().commitCanvas();
    if (resolvedMove) {
      resolvedMove.x = clampedBoardLocalX;
      resolvedMove.y = clampedBoardLocalY;
    }
    return { handled, outOfBounds, resolvedMove };
  }
  if (outOfBounds) {
    const node = event.target;
    const inOverlay = isInDragOverlay(node);
    const boardOriginX = inOverlay ? sourceLayout.xCoordinate : 0;
    const boardOriginY = inOverlay ? sourceLayout.yCoordinate : 0;
    if (coordinateOrigin === 'center') {
      node.position({
        x: prevX + layerWidth / 2 + boardOriginX,
        y: prevY + layerHeight / 2 + boardOriginY,
      });
    } else {
      node.position({ x: prevX + boardOriginX, y: prevY + boardOriginY });
    }
    node.getLayer()?.batchDraw();
    if (inOverlay && !skipRestoreToBoard) {
      moveNodeBackToBoard(node, sourceLayoutId);
    }
    return { handled, outOfBounds };
  }
  useArtworkEditorStore.getState().updateLayerBounds(sourceLayoutId, layerId, {
    xCoordinate: clampedBoardLocalX,
    yCoordinate: clampedBoardLocalY,
  });
  if (!skipCommit) useArtworkEditorStore.getState().commitCanvas();
  if (isInDragOverlay(event.target) && !skipRestoreToBoard) {
    moveNodeBackToBoard(event.target, sourceLayoutId);
  }
  if (resolvedMove) {
    resolvedMove.x = clampedBoardLocalX;
    resolvedMove.y = clampedBoardLocalY;
  }
  return { handled, outOfBounds, resolvedMove };
}
