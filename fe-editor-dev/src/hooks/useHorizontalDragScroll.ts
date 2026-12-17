import { useCallback, useRef } from 'react';
import type React from 'react';

const DRAG_THRESHOLD = 4;

type DragState = { pointerId: number; startX: number; startScroll: number; dragged: boolean };

export function useHorizontalDragScroll<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const drag = useRef<DragState | null>(null);
  const suppressClick = useRef(false);

  const onPointerDown = useCallback((event: React.PointerEvent<T>) => {
    suppressClick.current = false;
    const el = ref.current;
    if (!el || event.pointerType !== 'mouse' || event.button !== 0) return;
    if (el.scrollWidth <= el.clientWidth) return;
    drag.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startScroll: el.scrollLeft,
      dragged: false,
    };
  }, []);

  const onPointerMove = useCallback((event: React.PointerEvent<T>) => {
    const el = ref.current;
    const state = drag.current;
    if (!el || !state || state.pointerId !== event.pointerId) return;
    const delta = event.clientX - state.startX;
    if (!state.dragged) {
      if (Math.abs(delta) < DRAG_THRESHOLD) return;
      state.dragged = true;
      el.setPointerCapture(event.pointerId);
    }
    el.scrollLeft = state.startScroll - delta;
  }, []);

  const endDrag = useCallback((event: React.PointerEvent<T>, suppressNextClick: boolean) => {
    const el = ref.current;
    const state = drag.current;
    if (!el || !state || state.pointerId !== event.pointerId) return;
    drag.current = null;
    if (!state.dragged) return;
    suppressClick.current = suppressNextClick;
    if (el.hasPointerCapture(event.pointerId)) el.releasePointerCapture(event.pointerId);
  }, []);

  const onPointerUp = useCallback(
    (event: React.PointerEvent<T>) => endDrag(event, true),
    [endDrag],
  );

  const onPointerCancel = useCallback(
    (event: React.PointerEvent<T>) => endDrag(event, false),
    [endDrag],
  );

  const onClickCapture = useCallback((event: React.MouseEvent<T>) => {
    if (!suppressClick.current) return;
    suppressClick.current = false;
    event.preventDefault();
    event.stopPropagation();
  }, []);

  return {
    ref,
    handlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp,
      onPointerCancel,
      onLostPointerCapture: onPointerCancel,
      onClickCapture,
    },
  };
}
