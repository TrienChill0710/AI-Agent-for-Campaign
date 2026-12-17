'use client';

import { useEffect } from 'react';
import { FALLBACK_IMAGE_URL } from '@/constants/editor.constants';

const FALLBACK_MARKER = 'data-makeit-fallback';

/**
 * Catches every `<img>` load failure across the app via a capture-phase
 * `error` listener on `document` and replaces the `src` with the fallback.
 *
 * Image `error` events do not bubble, but they do propagate during the capture
 * phase — the one mechanism that can handle every `<img>` (including those
 * rendered by `next/image`) from a single hook without touching any component.
 *
 * The marker attribute prevents the fallback itself from triggering an infinite
 * loop: when the fallback image fails to load the handler leaves it as-is.
 */
export default function GlobalImageFallback() {
  useEffect(() => {
    const handleImageError = (event: Event) => {
      const img = event.target as HTMLImageElement | null;
      if (!img || img.tagName !== 'IMG') return;

      if (img.hasAttribute(FALLBACK_MARKER) || img.src.endsWith(FALLBACK_IMAGE_URL)) return;

      img.setAttribute(FALLBACK_MARKER, '');
      img.src = FALLBACK_IMAGE_URL;
    };

    document.addEventListener('error', handleImageError, true);

    return () => {
      document.removeEventListener('error', handleImageError, true);
    };
  }, []);

  return null;
}
