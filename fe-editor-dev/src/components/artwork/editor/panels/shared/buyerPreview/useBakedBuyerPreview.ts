'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { mediaPathOf } from '@makeit-pod/core/artwork/bake/assets';
import type {
  ArtworkLayoutItem,
  ArtworkPersistedLayer,
} from '@makeit-pod/core/artwork/model/layout';
import { renderArtworkTexture } from '@/lib/artwork/artworkTexture';
import { sessionSourceAlias } from '@/lib/artwork/bakedLayerSpec';

const EMPTY_PREVIEW = { canvas: null, hasError: false };

/**
 * Layers with every `src` that is no stored file (a `blob:` buyer upload, a processed
 * photo, an outside URL) swapped for its session alias: the baker draws stored files only,
 * and `renderArtworkTexture` loads the real URL back from the alias.
 */
export function withSessionSources(
  layers: readonly ArtworkPersistedLayer[],
): ArtworkPersistedLayer[] {
  return layers.map((layer) => {
    const node = layer as Record<string, unknown>;
    let next = node;
    if (typeof node.src === 'string' && node.src && !mediaPathOf(node.src)) {
      next = { ...next, src: sessionSourceAlias(node.src) };
    }
    if (Array.isArray(node.layers)) {
      next = { ...next, layers: withSessionSources(node.layers as ArtworkPersistedLayer[]) };
    }
    return next === node ? layer : (next as unknown as ArtworkPersistedLayer);
  });
}

export type BakedBuyerPreview = {
  /** The last finished bake; kept while the next one paints. */
  canvas: HTMLCanvasElement | null;
  /** The latest bake failed (the canvas, if any, is from an earlier one). */
  hasError: boolean;
};

/**
 * The buyer preview board baked and painted by core (`renderArtworkTexture`), as the render
 * server and the campaign preview draw it, on a canvas `pixelSize` large. One render runs at
 * a time and only the latest request is kept; the last finished canvas stays shown while
 * the next one paints. Nothing renders while `enabled` is false.
 */
export function useBakedBuyerPreview(
  layout: ArtworkLayoutItem,
  layers: readonly ArtworkPersistedLayer[],
  pixelSize: { width: number; height: number },
  enabled: boolean,
): BakedBuyerPreview {
  const previewLayout = useMemo<ArtworkLayoutItem>(
    () => ({ ...layout, layers: withSessionSources(layers) }),
    [layout, layers],
  );
  const { width, height } = pixelSize;
  const [preview, setPreview] = useState<BakedBuyerPreview>(EMPTY_PREVIEW);
  const runningRef = useRef(false);
  const queuedRef = useRef<(() => Promise<void>) | null>(null);

  useEffect(() => {
    if (!enabled || width <= 0 || height <= 0) return;
    let cancelled = false;
    const run = async () => {
      runningRef.current = true;
      try {
        const texture = await renderArtworkTexture(previewLayout, { width, height });
        if (!cancelled) setPreview({ canvas: texture.canvas, hasError: false });
      } catch (error) {
        console.error('Failed to render buyer preview:', error);
        if (!cancelled) setPreview((current) => ({ canvas: current.canvas, hasError: true }));
      } finally {
        runningRef.current = false;
        const next = queuedRef.current;
        queuedRef.current = null;
        if (next) void next();
      }
    };
    if (runningRef.current) queuedRef.current = run;
    else void run();
    return () => {
      cancelled = true;
      // A request still waiting is dropped, not baked for nothing after this one.
      if (queuedRef.current === run) queuedRef.current = null;
    };
  }, [enabled, previewLayout, width, height]);

  return preview;
}
