'use client';

import { useEffect } from 'react';
import { useMockupRouteId } from '@/hooks/editor/useMockupRouteId';
import {
  TRANSFORM_SESSION_EDITOR_FIELDS,
  clearTransformSession,
  restoreTransformSession,
  writeTransformSession,
} from '@/lib/editor/transformSessionStorage';
import { selectIsTransformMode, useMockupEditorStore } from '@/stores/mockup';

const WRITE_DELAY_MS = 200;

const pendingUnmountClears = new Map<number, ReturnType<typeof setTimeout>>();

function isReloadedDocument(): boolean {
  const entry = performance.getEntriesByType('navigation')[0] as
    | PerformanceNavigationTiming
    | undefined;
  if (entry) return entry.type === 'reload';
  return performance.navigation?.type === performance.navigation?.TYPE_RELOAD;
}

export function useTransformSessionPersistence(routeMockupId?: string) {
  const mockupId = useMockupRouteId(routeMockupId);

  useEffect(() => {
    if (mockupId === null) return;

    const pendingClear = pendingUnmountClears.get(mockupId);
    if (pendingClear) {
      clearTimeout(pendingClear);
      pendingUnmountClears.delete(mockupId);
    }

    if (selectIsTransformMode(useMockupEditorStore.getState())) {
      writeTransformSession(mockupId);
    } else if (isReloadedDocument()) {
      restoreTransformSession(mockupId);
    } else {
      clearTransformSession(mockupId);
    }

    let timer: ReturnType<typeof setTimeout> | null = null;
    const flush = () => {
      timer = null;
      writeTransformSession(mockupId);
    };
    const schedule = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(flush, WRITE_DELAY_MS);
    };
    const cancel = () => {
      if (timer) clearTimeout(timer);
      timer = null;
    };

    const unsubscribe = useMockupEditorStore.subscribe((next, prev) => {
      const wasInMode = selectIsTransformMode(prev);
      if (!selectIsTransformMode(next)) {
        if (wasInMode) {
          cancel();
          clearTransformSession(mockupId);
        }
        return;
      }
      if (
        !wasInMode ||
        next.allPrintAreas !== prev.allPrintAreas ||
        next.selectedPrintAreaId !== prev.selectedPrintAreaId ||
        TRANSFORM_SESSION_EDITOR_FIELDS.some((field) => next[field] !== prev[field])
      ) {
        schedule();
      }
    });

    const handlePageHide = () => {
      if (timer) {
        cancel();
        flush();
      }
    };
    window.addEventListener('pagehide', handlePageHide);

    return () => {
      unsubscribe();
      cancel();
      window.removeEventListener('pagehide', handlePageHide);
      pendingUnmountClears.set(
        mockupId,
        setTimeout(() => {
          pendingUnmountClears.delete(mockupId);
          clearTransformSession(mockupId);
        }, 0),
      );
    };
  }, [mockupId]);
}
