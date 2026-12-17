'use client';

import { useEffect, useRef, useState } from 'react';
import type { ArtworkStarMapLayer } from '@makeit-pod/core/artwork/layers/starmap/schema';
import type { BakedLayerContent } from '@/lib/artwork/bakedLayerSpec';
import {
  loadStarMapContent,
  starMapContentCache,
  starMapContentKey,
} from '@/lib/artwork/starMap/render';

const REBAKE_DELAY_MS = 120;

/**
 * A star map's baked content, shared by the canvas and the previews. It depends on the
 * drawing settings only (the box stretches it, personalize is not drawn), so moving the
 * layer or editing its themes reuses it; changes after the first bake wait a moment.
 */
export function useStarMapContent(layer: ArtworkStarMapLayer): BakedLayerContent | null {
  const key = starMapContentKey(layer.starMap);
  const layerRef = useRef(layer);
  layerRef.current = layer;
  const requestRef = useRef(0);
  const [content, setContent] = useState<BakedLayerContent | null>(() =>
    starMapContentCache.peek(key),
  );

  useEffect(() => {
    let isActive = true;
    const requestId = ++requestRef.current;
    const cached = starMapContentCache.peek(key);
    if (cached) {
      setContent(cached);
      return;
    }
    const bake = async () => {
      try {
        const { content: baked } = await loadStarMapContent(layerRef.current);
        if (!baked || !isActive || requestRef.current !== requestId) return;
        setContent(baked);
      } catch {
        // Keep the last content; the next change bakes again.
      }
    };
    const debounce = requestId === 1 ? null : setTimeout(bake, REBAKE_DELAY_MS);
    if (debounce === null) void bake();
    return () => {
      isActive = false;
      if (debounce !== null) clearTimeout(debounce);
    };
  }, [key]);

  return content;
}
