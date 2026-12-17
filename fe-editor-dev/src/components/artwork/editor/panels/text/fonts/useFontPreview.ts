'use client';

import { useEffect, useRef, useState } from 'react';
import { ensureCssFontFace } from '@/lib/artwork/textEngine/fonts/fontLoader';
import { getFontEntry, registerFont } from '@/stores/artwork/fontRegistryStore';
import { registerCatalogFont } from '@/lib/artwork/textEngine/fonts/providers/fontCatalogProvider';
import type { FontPickerItem } from './useFontPickerData';

export function useFontPreview<T extends HTMLElement>(item: FontPickerItem) {
  const ref = useRef<T>(null);
  const [previewReady, setPreviewReady] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        if (item.catalog) registerCatalogFont(item.catalog);
        if (item.entry && !getFontEntry(item.family)) registerFont(item.entry);
        ensureCssFontFace(item.family, 400)
          .then(() => setPreviewReady(true))
          .catch(() => setPreviewReady(false));
      },
      { threshold: 0.1 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [item]);

  return {
    ref,
    previewReady,
    previewStyle: previewReady ? { fontFamily: `"${item.family}"` } : undefined,
  };
}
