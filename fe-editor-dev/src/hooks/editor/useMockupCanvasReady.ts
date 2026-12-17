'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * If the mockup image neither loads nor errors within this window (e.g. the
 * backend host hangs), stop blocking the canvas so the editor stays usable
 * instead of showing "Loading mockup..." forever.
 */
const MOCKUP_IMAGE_LOAD_TIMEOUT_MS = 15_000;

export function useMockupCanvasReady(backgroundImage: string | null) {
  const hasCompletedInitialLoadRef = useRef(false);
  const [isMockupImageReady, setIsMockupImageReady] = useState(() => !backgroundImage);
  const [isMockupImageFailed, setIsMockupImageFailed] = useState(false);

  useEffect(() => {
    if (hasCompletedInitialLoadRef.current) return;
    setIsMockupImageReady(!backgroundImage);
  }, [backgroundImage]);

  const handleMockupImageReady = useCallback(() => {
    hasCompletedInitialLoadRef.current = true;
    setIsMockupImageReady(true);
    setIsMockupImageFailed(false);
  }, []);

  const handleMockupImageError = useCallback(() => {
    hasCompletedInitialLoadRef.current = true;
    setIsMockupImageFailed(true);
  }, []);

  // Safety net: a hanging image request (no load, no error) must not block the
  // editor forever. Treat it as failed after the timeout.
  useEffect(() => {
    if (!backgroundImage || isMockupImageReady || isMockupImageFailed) return;

    const timeoutId = window.setTimeout(() => {
      hasCompletedInitialLoadRef.current = true;
      setIsMockupImageFailed(true);
    }, MOCKUP_IMAGE_LOAD_TIMEOUT_MS);

    return () => window.clearTimeout(timeoutId);
  }, [backgroundImage, isMockupImageReady, isMockupImageFailed]);

  const isMockupImageBlocked = !isMockupImageReady && !isMockupImageFailed;

  return {
    isMockupImageReady,
    showCanvasLoading: !!backgroundImage && isMockupImageBlocked,
    shouldRenderPrintAreas: !backgroundImage || !isMockupImageBlocked,
    handleMockupImageReady,
    handleMockupImageError,
  };
}
