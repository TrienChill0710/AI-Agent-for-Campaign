'use client';

import type { ArtworkRuntimePluginLayer } from '@makeit-pod/core/artwork/plugin/runtime/layer';
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import {
  runtimeAssetUrlsVersion,
  subscribeRuntimeAssetUrls,
} from '@/lib/artwork/runtimePlugins/assetUrls';
import {
  loadRuntimeLayerContent,
  peekRuntimeLayerContent,
  type RuntimeLayerContent,
  runtimeContentKey,
} from '@/lib/artwork/runtimePlugins/content';

/** A props edit (typing in the panel) re-bakes once it pauses. */
const REBAKE_DEBOUNCE_MS = 150;
/** Bakes of one key made again for new file URLs, at most: some images never resolve. */
const MAX_URL_RETRIES = 3;

function cachedContent(key: string): RuntimeLayerContent | null {
  const content = peekRuntimeLayerContent(key);
  return content ? { status: 'ready', content, complete: true } : null;
}

/**
 * The bake of a runtime plugin layer for its canvas item: at once on mount (or from the
 * cache), again when what it depends on changes (pinned version, props, size; debounced),
 * and again when a bake missing some of its images could now draw them: the editor learnt
 * a new file URL after that bake started (`runtimeAssetUrl`), a few times at most.
 */
export function useRuntimeLayerContent(
  layer: ArtworkRuntimePluginLayer,
): RuntimeLayerContent | null {
  // Only what the bake depends on: moving the layer never rebuilds the key (props can be large).
  const { plugin, props, width, height } = layer;
  const key = useMemo(
    () => runtimeContentKey({ plugin, props, width, height }),
    [plugin, props, width, height],
  );
  const layerRef = useRef(layer);
  layerRef.current = layer;
  const bakeCountRef = useRef(0);
  const [result, setResult] = useState<RuntimeLayerContent | null>(() => cachedContent(key));
  const assetUrls = useSyncExternalStore(
    subscribeRuntimeAssetUrls,
    runtimeAssetUrlsVersion,
    runtimeAssetUrlsVersion,
  );
  // The URL registry's version when the shown bake started, and how often this key was
  // baked again for new URLs: only URLs learnt after a bake started can help it, and a
  // layer that can never be complete must not bake forever.
  const bakedAtUrlsRef = useRef(assetUrls);
  const retriesRef = useRef({ key, count: 0 });
  const [retry, setRetry] = useState(0);
  const isIncomplete = result?.status === 'ready' && !result.complete;

  useEffect(() => {
    if (!isIncomplete || assetUrls <= bakedAtUrlsRef.current) return;
    const retries = retriesRef.current;
    if (retries.key !== key) retriesRef.current = { key, count: 0 };
    if (retriesRef.current.count >= MAX_URL_RETRIES) return;
    retriesRef.current.count += 1;
    setRetry((value) => value + 1);
  }, [assetUrls, isIncomplete, key]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: `retry` asks for another bake
  useEffect(() => {
    const cached = peekRuntimeLayerContent(key);
    if (cached) {
      setResult({ status: 'ready', content: cached, complete: true });
      return;
    }
    let active = true;
    const bake = () => {
      bakedAtUrlsRef.current = runtimeAssetUrlsVersion();
      void loadRuntimeLayerContent(layerRef.current).then((next) => {
        if (active) setResult(next);
      });
    };
    if (bakeCountRef.current++ === 0) {
      bake();
      return () => {
        active = false;
      };
    }
    const timer = setTimeout(bake, REBAKE_DEBOUNCE_MS);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [key, retry]);

  return result;
}
