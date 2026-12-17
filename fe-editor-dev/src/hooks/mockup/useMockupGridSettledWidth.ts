'use client';

import { useLayoutEffect, useRef } from 'react';
import { useSidebarCollapsed } from '@/hooks/useSidebarCollapsed';
import { SIDEBAR_COLLAPSED_WIDTH, SIDEBAR_EXPANDED_WIDTH } from '@/hooks/useSidebarMotion';

const SETTLE_TIMEOUT = 1200;

export function useMockupGridSettledWidth(element: HTMLElement | null) {
  const { isCollapsed } = useSidebarCollapsed();
  const previous = useRef(isCollapsed);
  const target = useRef<number | null>(null);

  useLayoutEffect(() => {
    if (previous.current === isCollapsed) return;
    previous.current = isCollapsed;
    const container = element?.parentElement;
    if (!element || !container || typeof ResizeObserver === 'undefined') return;

    const delta = (SIDEBAR_EXPANDED_WIDTH - SIDEBAR_COLLAPSED_WIDTH) * (isCollapsed ? 1 : -1);
    const settled = (target.current ?? container.clientWidth) + delta;
    target.current = settled;
    const style = getComputedStyle(container);
    const padding = Number.parseFloat(style.paddingLeft) + Number.parseFloat(style.paddingRight);
    element.style.width = `${settled - padding}px`;

    const release = () => {
      observer.disconnect();
      window.clearTimeout(timeout);
      element.style.width = '';
      target.current = null;
    };
    const observer = new ResizeObserver(() => {
      if (Math.abs(container.clientWidth - settled) < 1) release();
    });
    observer.observe(container);
    const timeout = window.setTimeout(release, SETTLE_TIMEOUT);

    return () => {
      observer.disconnect();
      window.clearTimeout(timeout);
    };
  }, [element, isCollapsed]);
}
