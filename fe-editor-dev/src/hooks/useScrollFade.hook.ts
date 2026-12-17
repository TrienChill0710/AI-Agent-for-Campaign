'use client';

import { type RefObject, useCallback, useEffect, useState } from 'react';

export function useScrollFade<T extends HTMLElement>(ref: RefObject<T | null>) {
  const [showFade, setShowFade] = useState(false);

  const updateFade = useCallback(() => {
    const el = ref.current;
    if (!el) {
      setShowFade(false);
      return;
    }
    const max = el.scrollHeight - el.clientHeight;
    setShowFade(max > 1 && el.scrollTop < max - 1);
  }, [ref]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    updateFade();
    const resizeObserver = new ResizeObserver(updateFade);
    resizeObserver.observe(el);
    const mutationObserver = new MutationObserver(updateFade);
    mutationObserver.observe(el, { childList: true, subtree: true });
    return () => {
      resizeObserver.disconnect();
      mutationObserver.disconnect();
    };
  }, [ref, updateFade]);

  return { showFade, updateFade };
}
