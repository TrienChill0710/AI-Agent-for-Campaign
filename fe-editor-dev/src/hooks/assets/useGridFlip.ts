import { useLayoutEffect } from 'react';
import { PANEL_MOTION } from '@/constants/assets.constant';
/** Dragging the window edge moves a few pixels a frame; only a jump like the panel's animates. */
const MIN_JUMP = 24;

type Box = { left: number; top: number; width: number; height: number };

/** Layout boxes, which ignore a running animation's transform, unlike getBoundingClientRect. */
const boxOf = (el: HTMLElement): Box => ({
  left: el.offsetLeft,
  top: el.offsetTop,
  width: el.offsetWidth,
  height: el.offsetHeight,
});

/**
 * When the grid's width jumps, e.g. as the info panel opens, each card glides and scales
 * from where it was to where it now sits, instead of snapping there in one frame. Only
 * transform animates, so no frame lays the grid out again.
 */
export function useGridFlip(grid: HTMLElement | null) {
  useLayoutEffect(() => {
    if (!grid || typeof ResizeObserver === 'undefined') return;

    const boxes = new WeakMap<Element, Box>();
    // A `display: contents` wrapper has no box of its own; its cards are the grid's items.
    const cards = () =>
      (Array.from(grid.children) as HTMLElement[]).flatMap((child) =>
        getComputedStyle(child).display === 'contents'
          ? (Array.from(child.children) as HTMLElement[])
          : [child],
      );
    const remember = () => {
      for (const card of cards()) boxes.set(card, boxOf(card));
    };

    let width = grid.offsetWidth;
    remember();

    const resize = new ResizeObserver(() => {
      const next = grid.offsetWidth;
      const jumped = Math.abs(next - width) >= MIN_JUMP;
      width = next;
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      if (jumped && !reduced) {
        // Every box is read before any animation starts, so the reads cost one layout.
        const viewport = window.innerHeight;
        const moves = cards().flatMap((card) => {
          const from = boxes.get(card);
          const to = boxOf(card);
          if (!from || !to.width || !to.height) return [];
          // Off-screen cards just take their new place.
          const top = card.getBoundingClientRect().top;
          if (top > viewport || top + to.height < 0) return [];
          const move = {
            card,
            dx: from.left - to.left,
            dy: from.top - to.top,
            sx: from.width / to.width,
            sy: from.height / to.height,
          };
          const still = !move.dx && !move.dy && move.sx === 1 && move.sy === 1;
          return still ? [] : [move];
        });

        for (const { card, dx, dy, sx, sy } of moves) {
          card.animate(
            [
              {
                transformOrigin: '0 0',
                transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})`,
              },
              { transformOrigin: '0 0', transform: 'none' },
            ],
            { duration: PANEL_MOTION.duration, easing: PANEL_MOTION.easing },
          );
        }
      }
      remember();
    });
    resize.observe(grid);

    // Cards added or removed later need a starting box too.
    const mutation = new MutationObserver(remember);
    mutation.observe(grid, { childList: true });

    return () => {
      resize.disconnect();
      mutation.disconnect();
    };
  }, [grid]);
}
