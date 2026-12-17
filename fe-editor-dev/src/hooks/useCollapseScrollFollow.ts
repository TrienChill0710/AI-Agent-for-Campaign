import { useEffect, useRef } from 'react';

const COLLAPSE_DURATION_MS = 200;
const REVEAL_DURATION_MS = 240;

const easeInOut = (t: number) => t * t * (3 - 2 * t);

function scrollParentOf(node: HTMLElement): HTMLElement | null {
  for (let parent = node.parentElement; parent; parent = parent.parentElement) {
    const { overflowY } = getComputedStyle(parent);
    if (overflowY === 'auto' || overflowY === 'scroll') return parent;
  }
  return null;
}

export function useCollapseScrollFollow<T extends HTMLElement>(isExpanded: boolean) {
  const ref = useRef<T | null>(null);
  const wasExpandedRef = useRef(isExpanded);

  useEffect(() => {
    const wasExpanded = wasExpandedRef.current;
    wasExpandedRef.current = isExpanded;
    const node = ref.current;
    if (!node || isExpanded === wasExpanded) return;
    const startedAt = performance.now();
    let frame = 0;

    if (isExpanded) {
      frame = requestAnimationFrame(function follow(now) {
        node.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        if (now - startedAt < REVEAL_DURATION_MS) frame = requestAnimationFrame(follow);
      });
      return () => cancelAnimationFrame(frame);
    }

    const scroller = scrollParentOf(node);
    const header = node.firstElementChild;
    if (!scroller || !(header instanceof HTMLElement)) return;
    const bodyHeight = node.offsetHeight - header.offsetHeight;
    const from = scroller.scrollTop;
    const to = Math.max(
      0,
      Math.min(from, scroller.scrollHeight - bodyHeight - scroller.clientHeight),
    );
    if (to >= from || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    frame = requestAnimationFrame(function follow(now) {
      const progress = Math.min(1, (now - startedAt) / COLLAPSE_DURATION_MS);
      scroller.scrollTop = from - (from - to) * easeInOut(progress);
      if (progress < 1) frame = requestAnimationFrame(follow);
    });
    return () => cancelAnimationFrame(frame);
  }, [isExpanded]);

  return ref;
}
