'use client';

import { type RefObject, useEffect, useState } from 'react';

export function useNearViewport(
  ref: RefObject<Element | null>,
  root: Element | null,
  rootMargin: string,
) {
  const [isNear, setIsNear] = useState(false);

  useEffect(() => {
    const target = ref.current;
    if (!target || !root) return;
    const observer = new IntersectionObserver(
      (entries) => setIsNear(entries[entries.length - 1].isIntersecting),
      { root, rootMargin },
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [ref, root, rootMargin]);

  return isNear;
}
