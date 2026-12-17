'use client';

import { useCallback, useEffect, useRef } from 'react';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';

/**
 * Wraps the "resize all layouts → zoom-to-fit" flow.
 *
 * After `resizeArtworkCanvas` updates the store, React needs one render cycle
 * to propagate the new `layoutItems` into `onZoomToFit`'s closure.  The hook
 * defers the zoom call until `onZoomToFit` is recreated with fresh dimensions
 * (signalled by the ref flag + effect), avoiding stale-closure issues.
 *
 * @returns `handleResize(width, height)` — call this from the UI.
 */
export function useArtworkResize(
  resizeArtworkCanvas: (width: number, height: number) => void,
  onZoomToFit: () => void,
): (width: number, height: number) => void {
  const pendingRef = useRef(false);

  useEffect(() => {
    if (!pendingRef.current) return;
    pendingRef.current = false;
    onZoomToFit();
    // onZoomToFit is recreated by useArtworkCanvasToolbar whenever layoutItems
    // changes, so this dep is sufficient — no need to list layoutItems separately.
  }, [onZoomToFit]);

  return useCallback(
    (width: number, height: number) => {
      const before = useArtworkEditorStore.getState().layoutItems;
      resizeArtworkCanvas(width, height);
      // The store is a no-op when the rounded size is unchanged — only arm
      // the deferred zoom when layoutItems actually changed. Otherwise a
      // stale pending flag would fire a spurious zoom-to-fit on the next
      // unrelated layout change.
      if (useArtworkEditorStore.getState().layoutItems !== before) {
        pendingRef.current = true;
      }
    },
    [resizeArtworkCanvas],
  );
}
