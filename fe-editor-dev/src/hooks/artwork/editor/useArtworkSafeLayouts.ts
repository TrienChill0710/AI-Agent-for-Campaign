import { useMemo, useRef } from 'react';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { normalizeTitle } from '@/stores/artworkEditorStore';

type CacheEntry = { source: ArtworkLayoutItem; normalized: ArtworkLayoutItem };

export function useArtworkSafeLayouts(layoutItems: ArtworkLayoutItem[]): ArtworkLayoutItem[] {
  const cacheRef = useRef<Map<string, CacheEntry>>(new Map());
  const resultRef = useRef<ArtworkLayoutItem[]>([]);

  return useMemo(() => {
    const nextCache = new Map<string, CacheEntry>();
    let anyChanged = false;
    const result = layoutItems.map((item, index) => {
      const name = normalizeTitle(item.name, `Layout #${index + 1}`);
      const cached = cacheRef.current.get(item.id);
      // Reuse the previously normalized object when both the source item reference and
      // the computed name are unchanged. The store shares references for untouched items,
      // so this keeps the `board` prop identity stable across edits — letting the memoized
      // ArtworkBoardCard skip re-rendering (and remounting its Konva Stage) when an
      // unrelated layout changes.
      const normalized =
        cached && cached.source === item && cached.normalized.name === name
          ? cached.normalized
          : { ...item, name };
      if (normalized !== cached?.normalized) anyChanged = true;
      nextCache.set(item.id, { source: item, normalized });
      return normalized;
    });
    cacheRef.current = nextCache;
    // Keep the array identity stable when no item changed. Without this, every
    // store update (e.g. a single layer's warp payload commit) produces a new
    // array reference even though all items are referentially identical, which
    // breaks ArtworkCanvasStage's React.memo and re-renders all boards + text
    // layers — a ~100ms cascade that reads as the drag-end blink.
    if (!anyChanged && result.length === resultRef.current.length) {
      return resultRef.current;
    }
    resultRef.current = result;
    return result;
  }, [layoutItems]);
}
