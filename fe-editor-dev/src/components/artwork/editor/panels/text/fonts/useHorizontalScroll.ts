'use client';

import { useEffect, useRef } from 'react';

const DRAG_THRESHOLD = 4;
const SMOOTHING = 0.18;
const LINE_HEIGHT = 16;

export function useHorizontalScroll<T extends HTMLElement>() {
  const ref = useRef<T>(null);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;

    let target = node.scrollLeft;
    let frame: number | null = null;

    const step = () => {
      const distance = target - node.scrollLeft;
      if (Math.abs(distance) < 1) {
        node.scrollLeft = target;
        frame = null;
        return;
      }
      const move = distance * SMOOTHING;
      node.scrollLeft += Math.abs(move) < 1 ? Math.sign(distance) : move;
      frame = requestAnimationFrame(step);
    };

    const handleWheel = (event: WheelEvent) => {
      const max = node.scrollWidth - node.clientWidth;
      if (max <= 0) return;
      if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
      event.preventDefault();
      const delta = event.deltaMode === 1 ? event.deltaY * LINE_HEIGHT : event.deltaY;
      target = Math.min(max, Math.max(0, (frame === null ? node.scrollLeft : target) + delta));
      if (frame === null) frame = requestAnimationFrame(step);
    };

    let startX = 0;
    let startScroll = 0;
    let pressed = false;
    let dragged = false;

    const handlePointerDown = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return;
      pressed = true;
      dragged = false;
      startX = event.clientX;
      startScroll = node.scrollLeft;
    };
    const handlePointerMove = (event: PointerEvent) => {
      if (!pressed) return;
      const delta = event.clientX - startX;
      if (!dragged && Math.abs(delta) < DRAG_THRESHOLD) return;
      dragged = true;
      if (frame !== null) {
        cancelAnimationFrame(frame);
        frame = null;
      }
      node.scrollLeft = startScroll - delta;
      target = node.scrollLeft;
    };
    const handlePointerUp = () => {
      pressed = false;
    };
    const swallowClickAfterDrag = (event: MouseEvent) => {
      if (!dragged) return;
      event.preventDefault();
      event.stopPropagation();
      dragged = false;
    };

    node.addEventListener('wheel', handleWheel, { passive: false });
    node.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    node.addEventListener('click', swallowClickAfterDrag, true);
    return () => {
      if (frame !== null) cancelAnimationFrame(frame);
      node.removeEventListener('wheel', handleWheel);
      node.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      node.removeEventListener('click', swallowClickAfterDrag, true);
    };
  }, []);

  return ref;
}
