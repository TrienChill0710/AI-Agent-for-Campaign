'use client';

import type React from 'react';
import { useCallback, useEffect, useRef } from 'react';
import type { BoardSelectEvent } from '@/hooks/artwork/editor/useBoardSelectionActions';
import { useRafBatchedCallback } from '@/hooks/useRafBatchedCallback';

type UseArtworkLayoutDragParams = {
  boardX: number;
  boardY: number;
  zoom: number;
  isDraggable: boolean;
  onSelect: (event: BoardSelectEvent) => void;
  onMoveLayout: (x: number, y: number) => void;
};

type DragState = {
  pointerId: number;
  startX: number;
  startY: number;
  originX: number;
  originY: number;
  moved: boolean;
};

const BOARD_DRAG_THRESHOLD_PX = 3;

export function useArtworkLayoutDrag({
  boardX,
  boardY,
  zoom,
  isDraggable,
  onSelect,
  onMoveLayout,
}: UseArtworkLayoutDragParams) {
  const dragRef = useRef<DragState | null>(null);
  const didDragRef = useRef(false);

  // rAF-batch onMoveLayout so multiple pointermove ticks in a single frame
  // coalesce into one store write. Flush on pointerup so the final position
  // is committed before any drag-end logic.
  const {
    schedule: scheduleMoveLayout,
    flush: flushMoveLayout,
    cancel: cancelMoveLayout,
  } = useRafBatchedCallback((x: number, y: number) => onMoveLayout(x, y));

  const handlePointerDown = useCallback<React.PointerEventHandler<HTMLElement>>(
    (event) => {
      if (!isDraggable || event.button !== 0) return;

      event.stopPropagation();
      onSelect({ shiftKey: event.shiftKey, type: 'mousedown' });

      didDragRef.current = false;
      dragRef.current = {
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        originX: boardX,
        originY: boardY,
        moved: false,
      };

      event.currentTarget.setPointerCapture(event.pointerId);
    },
    [boardX, boardY, isDraggable, onSelect],
  );

  const handlePointerMove = useCallback<React.PointerEventHandler<HTMLElement>>(
    (event) => {
      const drag = dragRef.current;
      if (!drag) return;

      event.stopPropagation();
      const screenDx = event.clientX - drag.startX;
      const screenDy = event.clientY - drag.startY;
      if (!drag.moved && Math.hypot(screenDx, screenDy) < BOARD_DRAG_THRESHOLD_PX) return;

      drag.moved = true;
      didDragRef.current = true;
      scheduleMoveLayout(drag.originX + screenDx / zoom, drag.originY + screenDy / zoom);
    },
    [scheduleMoveLayout, zoom],
  );

  const handlePointerUp = useCallback<React.PointerEventHandler<HTMLElement>>(
    (event) => {
      const drag = dragRef.current;
      if (!drag) return;

      // Flush any pending rAF-batched moveLayout so the final position is
      // committed before drag-end logic runs.
      flushMoveLayout();
      dragRef.current = null;
      if (event.currentTarget.hasPointerCapture(drag.pointerId)) {
        event.currentTarget.releasePointerCapture(drag.pointerId);
      }
    },
    [flushMoveLayout],
  );

  // Cancel any pending rAF on unmount so no write fires after the hook is gone.
  useEffect(() => () => cancelMoveLayout(), [cancelMoveLayout]);

  return {
    handlePointerDown,
    handlePointerMove,
    handlePointerUp,
    didDragRef,
  };
}
