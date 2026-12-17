import type { BakedLayerContent } from '@/lib/artwork/bakedLayerSpec';

export interface BakedContentResult {
  content: BakedLayerContent | null;
  degraded?: boolean;
}

/**
 * Back-off before re-baking a `degraded` result (a font or brush failed to load and a
 * fallback was drawn), shared by the canvas (`useBakedLayerContent`) and the layer thumbnails.
 * The loaders forget a failed fetch and this cache never stores a degraded result, so a retry
 * fetches again.
 */
export const DEGRADED_RETRY_DELAYS_MS = [1000, 2000, 4000, 8000, 16000] as const;

export interface BakedContentCache {
  peek: (key: string) => BakedLayerContent | null;
  load: (key: string, bake: () => Promise<BakedContentResult>) => Promise<BakedContentResult>;
}

const DEFAULT_LIMIT = 8;

export function createBakedContentCache(limit = DEFAULT_LIMIT): BakedContentCache {
  const contents = new Map<string, BakedLayerContent>();
  const pending = new Map<string, Promise<BakedContentResult>>();

  function store(key: string, content: BakedLayerContent) {
    contents.delete(key);
    contents.set(key, content);
    if (contents.size > limit) {
      const oldest = contents.keys().next().value;
      if (oldest !== undefined) contents.delete(oldest);
    }
  }

  return {
    peek: (key) => contents.get(key) ?? null,
    load: (key, bake) => {
      const cached = contents.get(key);
      if (cached) return Promise.resolve({ content: cached });
      const running = pending.get(key);
      if (running) return running;
      const started = bake()
        .then((result) => {
          if (result.content && !result.degraded) store(key, result.content);
          return result;
        })
        .finally(() => pending.delete(key));
      pending.set(key, started);
      return started;
    },
  };
}
