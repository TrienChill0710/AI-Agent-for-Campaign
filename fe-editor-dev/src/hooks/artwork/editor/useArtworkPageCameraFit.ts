'use client';

import { useEffect, useRef } from 'react';

/**
 * Zoom-to-fit whenever the active page changes (switch, add, duplicate,
 * delete, or undo/redo navigating across pages) — skips the very first mount
 * so the document's own initial-load fit (in `useArtworkCanvasToolbar`) owns
 * the first frame. Deferred one animation frame so the new page's
 * `layoutItems` have rendered before we measure bounds.
 */
export function useArtworkPageCameraFit(
  activePageId: number | null,
  handleZoomToFit: () => void,
): void {
  const isFirstRenderRef = useRef(true);
  const previousPageIdRef = useRef(activePageId);

  useEffect(() => {
    if (isFirstRenderRef.current) {
      isFirstRenderRef.current = false;
      previousPageIdRef.current = activePageId;
      return;
    }
    if (previousPageIdRef.current === activePageId) return;
    previousPageIdRef.current = activePageId;

    const raf = requestAnimationFrame(() => handleZoomToFit());
    return () => cancelAnimationFrame(raf);
  }, [activePageId, handleZoomToFit]);
}
