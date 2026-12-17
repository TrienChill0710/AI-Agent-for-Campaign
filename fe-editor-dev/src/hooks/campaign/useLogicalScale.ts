'use client';

import { type RefObject, useLayoutEffect, useState } from 'react';

export function useLogicalScale(ref: RefObject<HTMLElement | null>, logicalSize: number) {
  const [scale, setScale] = useState(1);

  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    const update = () => {
      const width = element.clientWidth;
      if (width > 0) setScale(width / logicalSize);
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, [logicalSize, ref]);

  return scale;
}
