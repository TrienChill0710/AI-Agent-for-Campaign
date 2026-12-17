'use client';

import { useEffect, useRef, useState } from 'react';

const SKELETON_DELAY_MS = 150;
const SKELETON_MIN_MS = 300;

export function useSkeletonTiming(isLoading: boolean) {
  const [isShown, setIsShown] = useState(false);
  const shownAt = useRef(0);

  useEffect(() => {
    if (isLoading && !isShown) {
      const timer = window.setTimeout(() => {
        shownAt.current = performance.now();
        setIsShown(true);
      }, SKELETON_DELAY_MS);
      return () => window.clearTimeout(timer);
    }
    if (!isLoading && isShown) {
      const left = SKELETON_MIN_MS - (performance.now() - shownAt.current);
      const timer = window.setTimeout(() => setIsShown(false), Math.max(0, left));
      return () => window.clearTimeout(timer);
    }
  }, [isLoading, isShown]);

  return { isPending: isLoading || isShown, showSkeleton: isShown };
}
