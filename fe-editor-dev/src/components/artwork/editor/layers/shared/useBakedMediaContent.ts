'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import type { SyncLayerBaker } from '@makeit-pod/core/artwork/bake/types';
import type { RenderAssetKey } from '@makeit-pod/core/renderSpec/schema/spec';
import {
  type BakedLayerContent,
  bakeLayerSpec,
  sessionSourceUrl,
} from '@/lib/artwork/bakedLayerSpec';
import { editorMediaServices } from '@/lib/artwork/editorMediaServices';
import { getCachedImage, loadImage } from '@/lib/artwork/imageCache';
import { loadRenderAssetImage, renderAssetImage } from '@/lib/artwork/renderAssetImages';

type BakeableLayer = Parameters<typeof bakeLayerSpec>[0];

export type BakedMediaStatus = 'loading' | 'ready' | 'failed';

/**
 * An image or vector layer's content as the render server bakes it, baked at the display
 * box on every render (so a live resize matches the bake frame by frame) and painted by
 * `BakedContentShape`. Only loading is async: `waitFor` (a file whose size the bake needs)
 * first, then the assets the bake draws. While a changed layer loads (a new colour, another
 * file) the last content stays, so the layer does not flicker to a shimmer. `failed` when
 * baking omits the layer or an asset cannot be loaded, as the render server would leave it out.
 */
export function useBakedMediaContent<Layer extends BakeableLayer>(
  layer: Layer | null,
  bake: SyncLayerBaker<Layer>,
  box: { width: number; height: number },
  waitFor?: string,
): { content: BakedLayerContent | null; status: BakedMediaStatus } {
  // Bumped when a file finishes loading, so the bake below reads it.
  const [loadTick, setLoadTick] = useState(0);
  const waiting = Boolean(waitFor) && getCachedImage(waitFor ?? '') === undefined;
  const [waitFailed, setWaitFailed] = useState<string | null>(null);
  const isWaiting = waiting && waitFailed !== waitFor;

  useEffect(() => {
    if (!waitFor || !waiting) return;
    let cancelled = false;
    loadImage(waitFor)
      .then(() => {
        if (!cancelled) setLoadTick((tick) => tick + 1);
      })
      .catch(() => {
        if (!cancelled) setWaitFailed(waitFor);
      });
    return () => {
      cancelled = true;
    };
  }, [waitFor, waiting]);

  const { width, height } = box;
  // biome-ignore lint/correctness/useExhaustiveDependencies: loadTick re-bakes once a file has loaded
  const spec = useMemo(
    () =>
      layer && !isWaiting && width > 0 && height > 0
        ? bakeLayerSpec(layer, bake, editorMediaServices, { width, height })
        : null,
    [layer, bake, isWaiting, width, height, loadTick],
  );

  const assets = spec
    ? Object.entries(spec.placed.spec.assets).map(([key, asset]) => {
        const url = sessionSourceUrl(spec.sources[key] ?? '');
        return { key, url, asset, image: url ? renderAssetImage(url, asset) : null };
      })
    : [];
  const pending = assets.filter((entry) => entry.image === undefined);
  const pendingKey = pending.map((entry) => `${entry.key}|${entry.url}`).join('\n');

  // biome-ignore lint/correctness/useExhaustiveDependencies: pendingKey names what `pending` holds
  useEffect(() => {
    if (pending.length === 0) return;
    let cancelled = false;
    void Promise.all(pending.map((entry) => loadRenderAssetImage(entry.url, entry.asset))).then(
      () => {
        if (!cancelled) setLoadTick((tick) => tick + 1);
      },
    );
    return () => {
      cancelled = true;
    };
  }, [pendingKey]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: loadTick marks newly loaded images
  const content = useMemo((): BakedLayerContent | null => {
    if (!spec) return null;
    const images = new Map<RenderAssetKey, HTMLImageElement>();
    for (const entry of assets) if (entry.image) images.set(entry.key, entry.image);
    return { placed: spec.placed, assets: images };
  }, [spec, loadTick]);

  const failed = !layer || !spec || assets.some((entry) => entry.image === null);
  const status: BakedMediaStatus =
    layer && (isWaiting || pending.length > 0) ? 'loading' : failed ? 'failed' : 'ready';

  const lastContentRef = useRef<BakedLayerContent | null>(null);
  useEffect(() => {
    if (status === 'ready') lastContentRef.current = content;
    else if (status === 'failed') lastContentRef.current = null;
  });

  if (status === 'loading') return { content: lastContentRef.current, status };
  return { content: status === 'ready' ? content : null, status };
}
