'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { getScrollBehavior } from '@/hooks/useScrollEdges';

const SPY_SETTLE_MS = 150;
const SPY_START_MS = 400;
const SPY_MAX_LOCK_MS = 3000;

export function useMockupScrollSpy(scroller: HTMLElement | null, ids: readonly string[]) {
  const itemsRef = useRef(new Map<string, HTMLElement>());
  const isLockedRef = useRef(false);
  const lockTimerRef = useRef<number | null>(null);
  const maxTimerRef = useRef<number | null>(null);
  const frameRef = useRef<number | null>(null);
  const [spiedId, setSpiedId] = useState<string | null>(null);
  const activeId = spiedId !== null && ids.includes(spiedId) ? spiedId : (ids[0] ?? null);

  const registerItem = useCallback((id: string, element: HTMLElement | null) => {
    if (element) itemsRef.current.set(id, element);
    else itemsRef.current.delete(id);
  }, []);

  const sync = useCallback(() => {
    frameRef.current = null;
    if (!scroller || isLockedRef.current) return;
    const line = scroller.scrollTop + scroller.clientHeight / 2;
    let current: string | null = null;
    for (const id of ids) {
      const element = itemsRef.current.get(id);
      if (!element) continue;
      if (current === null || element.offsetTop <= line) current = id;
      else break;
    }
    setSpiedId((prev) => (prev === current ? prev : current));
  }, [ids, scroller]);

  const schedule = useCallback(() => {
    if (frameRef.current == null) frameRef.current = requestAnimationFrame(sync);
  }, [sync]);

  const unlock = useCallback(() => {
    isLockedRef.current = false;
    if (lockTimerRef.current != null) window.clearTimeout(lockTimerRef.current);
    if (maxTimerRef.current != null) window.clearTimeout(maxTimerRef.current);
    lockTimerRef.current = null;
    maxTimerRef.current = null;
    schedule();
  }, [schedule]);

  const armUnlock = useCallback(
    (delay: number) => {
      if (lockTimerRef.current != null) window.clearTimeout(lockTimerRef.current);
      lockTimerRef.current = window.setTimeout(unlock, delay);
    },
    [unlock],
  );

  useEffect(() => {
    if (!scroller) return;
    const handleScroll = () => {
      if (isLockedRef.current) armUnlock(SPY_SETTLE_MS);
      else schedule();
    };
    schedule();
    scroller.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      scroller.removeEventListener('scroll', handleScroll);
      if (frameRef.current != null) cancelAnimationFrame(frameRef.current);
      if (lockTimerRef.current != null) window.clearTimeout(lockTimerRef.current);
      if (maxTimerRef.current != null) window.clearTimeout(maxTimerRef.current);
      frameRef.current = null;
      lockTimerRef.current = null;
      maxTimerRef.current = null;
    };
  }, [armUnlock, schedule, scroller]);

  const scrollToMockup = useCallback(
    (id: string) => {
      const element = itemsRef.current.get(id);
      if (!scroller || !element) return;
      isLockedRef.current = true;
      armUnlock(SPY_START_MS);
      if (maxTimerRef.current != null) window.clearTimeout(maxTimerRef.current);
      maxTimerRef.current = window.setTimeout(unlock, SPY_MAX_LOCK_MS);
      setSpiedId(id);
      const top = element.offsetTop - (scroller.clientHeight - element.offsetHeight) / 2;
      scroller.scrollTo({ top: Math.max(0, top), behavior: getScrollBehavior() });
    },
    [armUnlock, scroller, unlock],
  );

  return { activeId, registerItem, scrollToMockup };
}
