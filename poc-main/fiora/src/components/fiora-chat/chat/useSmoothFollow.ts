import { useLayoutEffect, useRef } from 'react';

/** How long a follow glide takes when new content lands under the view. */
const FOLLOW_MS = 300;

/**
 * Keeps the thread pinned to the newest content while the reader is at the
 * bottom. Scrolling up (wheel up or drag) detaches; reaching the bottom again
 * re-attaches.
 */
export function useSmoothFollow(
  scroller: React.RefObject<HTMLDivElement | null>,
  content: React.RefObject<HTMLDivElement | null>,
  enabled: boolean,
) {
  const following = useRef(true);
  useLayoutEffect(() => {
    const viewport = scroller.current;
    const stack = content.current;
    if (!enabled || !viewport || !stack) return;
    following.current = viewport.scrollHeight - viewport.clientHeight - viewport.scrollTop <= 4;
    let frame = 0;
    let target = viewport.scrollTop;
    let applied = viewport.scrollTop;
    let origin = applied;
    let start = 0;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

    function draw(now: number) {
      if (!viewport || !following.current) return;
      const progress = reduced.matches ? 1 : Math.min(1, (now - start) / FOLLOW_MS);
      // Never aim past the current bottom: content may have shrunk mid-glide.
      const goal = Math.min(target, Math.max(0, viewport.scrollHeight - viewport.clientHeight));
      viewport.scrollTop = origin + (goal - origin) * (1 - (1 - progress) ** 3);
      applied = viewport.scrollTop;
      if (progress < 1) frame = requestAnimationFrame(draw);
    }

    function resize() {
      if (!viewport || !following.current) return;
      const bottom = Math.max(0, viewport.scrollHeight - viewport.clientHeight);
      if (target === bottom) return;
      if (bottom < target || bottom <= viewport.scrollTop) {
        // Content shrank (e.g. a trace collapsing): never glide toward the new
        // bottom. The browser clamps a pinned view frame by frame; a glide
        // would fight that and make the thread jerk.
        cancelAnimationFrame(frame);
        target = bottom;
        applied = viewport.scrollTop;
        return;
      }
      target = bottom;
      origin = viewport.scrollTop;
      start = performance.now();
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(draw);
    }

    function onScroll() {
      if (!viewport || Math.abs(viewport.scrollTop - applied) < 1) return;
      cancelAnimationFrame(frame);
      applied = viewport.scrollTop;
      following.current = viewport.scrollHeight - viewport.clientHeight - viewport.scrollTop <= 4;
    }

    function onWheel(event: WheelEvent) {
      if (event.deltaY >= 0) return;
      following.current = false;
      cancelAnimationFrame(frame);
    }

    const observer = new ResizeObserver(resize);
    observer.observe(stack);
    observer.observe(viewport);
    viewport.addEventListener('scroll', onScroll, { passive: true });
    viewport.addEventListener('wheel', onWheel, { passive: true });
    return () => {
      observer.disconnect();
      viewport.removeEventListener('scroll', onScroll);
      viewport.removeEventListener('wheel', onWheel);
      cancelAnimationFrame(frame);
    };
  }, [scroller, content, enabled]);
}
