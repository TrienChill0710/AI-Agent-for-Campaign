import { type RefObject, useCallback, useEffect, useRef, useState } from 'react';

export function getScrollBehavior(): ScrollBehavior {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
}

export function useScrollEdges<T extends HTMLElement>(ref: RefObject<T | null>) {
  const [edges, setEdges] = useState({ atStart: true, atEnd: true });
  const observedRef = useRef<{ node: T; observer: ResizeObserver } | null>(null);

  const syncEdges = useCallback(() => {
    const node = ref.current;
    if (!node) return;
    const atStart = node.scrollLeft <= 0;
    const atEnd = node.scrollLeft + node.clientWidth >= node.scrollWidth - 1;
    setEdges((prev) =>
      prev.atStart === atStart && prev.atEnd === atEnd ? prev : { atStart, atEnd },
    );
  }, [ref]);

  useEffect(() => {
    syncEdges();
    const node = ref.current;
    if (observedRef.current?.node === node) return;
    observedRef.current?.observer.disconnect();
    if (!node) {
      observedRef.current = null;
      return;
    }
    const observer = new ResizeObserver(syncEdges);
    observer.observe(node);
    observedRef.current = { node, observer };
  });

  useEffect(() => () => observedRef.current?.observer.disconnect(), []);

  return { ...edges, syncEdges };
}
