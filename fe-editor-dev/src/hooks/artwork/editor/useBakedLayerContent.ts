'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  type BakedContentCache,
  type BakedContentResult,
  DEGRADED_RETRY_DELAYS_MS,
} from '@/lib/artwork/bakedContentCache';
import type { BakedLayerContent } from '@/lib/artwork/bakedLayerSpec';

const REBAKE_DEBOUNCE_MS = 120;

/**
 * A canvas item's baked content for `cacheKey`: from `cache` when there, else `load()`ed —
 * the first bake at once, later ones debounced. The previous content stays shown until the
 * new one is ready (no flicker); a result for an outdated key is dropped. A degraded result is
 * shown at once and re-baked on `DEGRADED_RETRY_DELAYS_MS` until it comes back whole.
 */
export function useBakedLayerContent(
  cacheKey: string,
  cache: BakedContentCache,
  load: () => Promise<BakedContentResult>,
  label: string,
): BakedLayerContent | null {
  const requestRef = useRef(0);
  const loadRef = useRef(load);
  // Latest `load` for the bake effect below (layout effects run first), not written in render.
  useLayoutEffect(() => {
    loadRef.current = load;
  }, [load]);
  const [content, setContent] = useState<BakedLayerContent | null>(() => cache.peek(cacheKey));

  useEffect(() => {
    let isActive = true;
    const requestId = ++requestRef.current;
    const cached = cache.peek(cacheKey);
    if (cached) {
      setContent(cached);
      return;
    }
    let retry: ReturnType<typeof setTimeout> | null = null;
    async function bake(attempt = 0) {
      try {
        const { content: baked, degraded } = await loadRef.current();
        if (!isActive || requestRef.current !== requestId) return;
        setContent(baked);
        const delay = DEGRADED_RETRY_DELAYS_MS[attempt];
        if (degraded && delay !== undefined) retry = setTimeout(() => bake(attempt + 1), delay);
      } catch (error) {
        console.error(`${label} bake failed`, error);
      }
    }
    const isFirstBake = requestId === 1;
    const debounce = isFirstBake ? null : setTimeout(bake, REBAKE_DEBOUNCE_MS);
    if (isFirstBake) void bake();
    return () => {
      isActive = false;
      if (debounce !== null) clearTimeout(debounce);
      if (retry !== null) clearTimeout(retry);
    };
  }, [cacheKey, cache, label]);

  return content;
}
