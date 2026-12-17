'use client';

import { useEffect, useState } from 'react';
import { getCachedImage, loadImage } from '@/lib/artwork/imageCache';

export function useCachedImage(
  src: string,
): [HTMLImageElement | undefined, 'loading' | 'loaded' | 'failed'] {
  const [image, setImage] = useState<HTMLImageElement | undefined>(() =>
    src ? getCachedImage(src) : undefined,
  );
  const [status, setStatus] = useState<'loading' | 'loaded' | 'failed'>(() =>
    src && getCachedImage(src) ? 'loaded' : 'loading',
  );

  useEffect(() => {
    if (!src) {
      setImage(undefined);
      setStatus('loading');
      return;
    }

    const cached = getCachedImage(src);
    if (cached) {
      setImage(cached);
      setStatus('loaded');
      return;
    }

    let cancelled = false;
    setImage(undefined);
    setStatus('loading');

    loadImage(src).then(
      (img) => {
        if (!cancelled) {
          setImage(img);
          setStatus('loaded');
        }
      },
      () => {
        if (!cancelled) {
          setImage(undefined);
          setStatus('failed');
        }
      },
    );

    return () => {
      cancelled = true;
    };
  }, [src]);

  return [image, status];
}
