'use client';

import { startTransition, useEffect, useState } from 'react';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';

/**
 * False on mount, true from the first frame no camera animation is running.
 * True at once when a buyer preview is already open (switching layers inside
 * Personalize mode): no enter animation follows, so there is nothing to wait for.
 *
 * The buyer preview mounts in the same commit that enters Personalize mode,
 * and the camera focus animation starts in a parent effect right after. The
 * check waits one frame so that animation has started, then waits for it to
 * end, keeping heavy work (the core bake of the preview board) out of the animation.
 */
export function useMountAfterCameraSettles(): boolean {
  // The previous preview's origin is still set while this one renders (its
  // cleanup runs in the commit); on entering the mode it is null.
  const [isReady, setIsReady] = useState(
    () => useArtworkEditorStore.getState().buyerPreviewOrigin !== null,
  );

  useEffect(() => {
    if (isReady) return;
    // A transition, so the render that starts the bake yields to input instead of blocking.
    const ready = () => startTransition(() => setIsReady(true));
    let unsubscribe: (() => void) | null = null;
    const frame = requestAnimationFrame(() => {
      if (!useArtworkEditorStore.getState().isCameraAnimating) {
        ready();
        return;
      }
      unsubscribe = useArtworkEditorStore.subscribe((state) => {
        if (state.isCameraAnimating) return;
        unsubscribe?.();
        unsubscribe = null;
        ready();
      });
    });
    return () => {
      cancelAnimationFrame(frame);
      unsubscribe?.();
    };
  }, [isReady]);

  return isReady;
}
