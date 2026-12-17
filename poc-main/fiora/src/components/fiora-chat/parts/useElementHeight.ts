'use client';

import { useCallback, useRef, useState } from 'react';

/** Tracks an element's border-box height with a ResizeObserver. */
export function useElementHeight<T extends HTMLElement>() {
  const [height, setHeight] = useState<number | null>(null);
  const observer = useRef<ResizeObserver | null>(null);

  const ref = useCallback((node: T | null) => {
    observer.current?.disconnect();
    observer.current = null;
    if (!node) return;
    setHeight(node.getBoundingClientRect().height);
    observer.current = new ResizeObserver(([entry]) => {
      setHeight(entry.borderBoxSize?.[0]?.blockSize ?? entry.target.getBoundingClientRect().height);
    });
    observer.current.observe(node);
  }, []);

  return [ref, height] as const;
}
