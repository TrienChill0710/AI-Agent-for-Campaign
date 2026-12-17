'use client';

import { useCallback } from 'react';
import type { RefObject } from 'react';

/**
 * Fired (bubbles) on the toolbar element whenever its `--drag-dx/dy` CSS
 * variables change. Imperative positioners (viewport clamping) listen for it
 * on `document` so a live drag re-clamps without a React re-render.
 */
export const TOOLBAR_DRAG_DELTA_EVENT = 'toolbar-drag-delta';

export function useArtworkToolbarDragDelta(toolbarRef: RefObject<HTMLDivElement | null>) {
  const setDelta = useCallback(
    (dx: number, dy: number) => {
      const el = toolbarRef.current;
      if (!el) return;
      el.style.setProperty('--drag-dx', `${dx}px`);
      el.style.setProperty('--drag-dy', `${dy}px`);
      el.dispatchEvent(new CustomEvent(TOOLBAR_DRAG_DELTA_EVENT, { bubbles: true }));
    },
    [toolbarRef],
  );

  const resetDelta = useCallback(() => setDelta(0, 0), [setDelta]);

  return { setDelta, resetDelta };
}
