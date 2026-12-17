'use client';

import { useLayoutEffect } from 'react';

const EASE = 'cubic-bezier(0.2, 0.8, 0.2, 1)';
const DURATION = 240;

type Box = { x: number; y: number; width: number; height: number };
type Snapshot = { columns: number; boxes: Map<HTMLElement, Box> };

export function useColumnFlip(grid: HTMLElement | null, { resize = false } = {}) {
  useLayoutEffect(() => {
    if (!grid || typeof ResizeObserver === 'undefined' || !window.matchMedia) return;

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    const running = new Map<HTMLElement, Animation>();

    const snapshot = (): Snapshot => {
      const boxes = new Map<HTMLElement, Box>();
      for (const child of Array.from(grid.children) as HTMLElement[]) {
        if (!child.hidden) {
          boxes.set(child, {
            x: child.offsetLeft,
            y: child.offsetTop,
            width: child.offsetWidth,
            height: child.offsetHeight,
          });
        }
      }
      return {
        columns: getComputedStyle(grid).gridTemplateColumns.split(' ').length,
        boxes,
      };
    };

    const stopAll = () => {
      for (const animation of running.values()) animation.cancel();
      running.clear();
    };

    let previous: Snapshot | null = null;
    const observer = new ResizeObserver(() => {
      const next = snapshot();
      if (previous && previous.columns !== next.columns && !reduce.matches) {
        for (const [element, box] of next.boxes) {
          const old = previous.boxes.get(element);
          if (!old) continue;
          let offsetX = 0;
          let offsetY = 0;
          let scaleX = 1;
          let scaleY = 1;
          const active = running.get(element);
          if (active) {
            const transform = getComputedStyle(element).transform;
            if (transform !== 'none') {
              const matrix = new DOMMatrixReadOnly(transform);
              offsetX = matrix.m41;
              offsetY = matrix.m42;
              scaleX = matrix.a;
              scaleY = matrix.d;
            }
            active.cancel();
            running.delete(element);
          }
          const dx = old.x + offsetX - box.x;
          const dy = old.y + offsetY - box.y;
          const sx = resize && box.width ? (old.width * scaleX) / box.width : 1;
          const sy = resize && box.height ? (old.height * scaleY) / box.height : 1;
          if (
            Math.abs(dx) + Math.abs(dy) < 2 &&
            Math.abs(sx - 1) < 0.01 &&
            Math.abs(sy - 1) < 0.01
          ) {
            continue;
          }
          const animation = element.animate(
            [
              {
                transformOrigin: '0 0',
                transform: `translate3d(${dx}px, ${dy}px, 0) scale(${sx}, ${sy})`,
              },
              { transformOrigin: '0 0', transform: 'translate3d(0, 0, 0) scale(1, 1)' },
            ],
            { duration: DURATION, easing: EASE },
          );
          running.set(element, animation);
          const done = () => {
            if (running.get(element) === animation) running.delete(element);
          };
          animation.finished.then(done, done);
        }
      }
      previous = next;
    });
    observer.observe(grid);

    const onReduceChange = () => {
      if (reduce.matches) stopAll();
    };
    reduce.addEventListener('change', onReduceChange);

    return () => {
      observer.disconnect();
      reduce.removeEventListener('change', onReduceChange);
      stopAll();
    };
  }, [grid, resize]);
}
