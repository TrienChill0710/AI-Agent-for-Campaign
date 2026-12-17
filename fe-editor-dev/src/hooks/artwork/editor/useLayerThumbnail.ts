'use client';

import { useCallback, useEffect, useRef, useSyncExternalStore } from 'react';
import type {
  ArtworkLayoutItem,
  ArtworkPersistedLayer,
} from '@makeit-pod/core/artwork/model/layout';
import { layerUIOf } from '@/components/artwork/editor/layers/layerUIOf';
import type { BakedContentResult } from '@/lib/artwork/bakedContentCache';
import {
  type BakedThumbnail,
  forgetLayerThumbnail,
  getLayerThumbnail,
  layerThumbnailSource,
  pruneLayerThumbnails,
  requestLayerThumbnail,
  subscribeLayerThumbnail,
} from '@/lib/artwork/layerThumbnail';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';

const CONTENT_CHANGE_DEBOUNCE_MS = 150;
const HELD_SIGNATURE_LIMIT = 8;

const noThumbnail = () => undefined;

/** The thumbnail a layer plugin's UI gives `layer`, if any. */
function pluginThumbnailOf(layer: ArtworkPersistedLayer): BakedThumbnail | undefined {
  const ui = layerUIOf(layer);
  const thumbnail = ui?.thumbnail as
    | { content(layer: unknown): object; load(layer: unknown): Promise<BakedContentResult> }
    | undefined;
  if (!ui || !thumbnail) return undefined;
  return {
    kind: ui.kind,
    content: thumbnail.content(layer),
    load: () => thumbnail.load(layer),
  };
}

export function useLayerThumbnail(layer: ArtworkPersistedLayer | null | undefined): string | null {
  const layerId = layer && 'id' in layer ? String(layer.id) : '';
  const source = layer ? layerThumbnailSource(layer, pluginThumbnailOf(layer)) : null;
  const signature = source?.signature ?? null;
  const sourceRef = useRef(source);
  sourceRef.current = source;

  const subscribe = useCallback(
    (listener: () => void) => subscribeLayerThumbnail(layerId, listener),
    [layerId],
  );
  const entry = useSyncExternalStore(subscribe, () => getLayerThumbnail(layerId), noThumbnail);
  const isMissing = entry === undefined;

  const hydrationEpoch = useArtworkEditorStore((state) => state.hydrationEpoch);
  const lineage = `${hydrationEpoch}:${layerId}`;
  const heldRef = useRef<{ lineage: string; signatures: string[] }>({ lineage, signatures: [] });
  if (heldRef.current.lineage !== lineage) heldRef.current = { lineage, signatures: [] };
  if (signature !== null && !heldRef.current.signatures.includes(signature)) {
    heldRef.current.signatures = [...heldRef.current.signatures, signature].slice(
      -HELD_SIGNATURE_LIMIT,
    );
  }
  const isOwnEntry = entry !== undefined && heldRef.current.signatures.includes(entry.signature);

  const request = useCallback(() => {
    if (layerId && sourceRef.current) requestLayerThumbnail(layerId, sourceRef.current);
  }, [layerId]);

  useEffect(() => {
    if (!layerId) return;
    if (signature === null) {
      forgetLayerThumbnail(layerId);
      return;
    }
    if (!getLayerThumbnail(layerId)) {
      request();
      return;
    }
    const timer = setTimeout(request, CONTENT_CHANGE_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [layerId, signature, request]);

  useEffect(() => {
    if (isMissing) request();
  }, [isMissing, request]);

  return source && isOwnEntry ? (entry?.url ?? null) : null;
}

function collectLayerIds(layers: readonly ArtworkPersistedLayer[], ids: Set<string>) {
  for (const layer of layers) {
    if ('id' in layer) ids.add(String(layer.id));
    const children = (layer as { layers?: unknown }).layers;
    if (Array.isArray(children)) collectLayerIds(children as ArtworkPersistedLayer[], ids);
  }
}

export function useLayerThumbnailPruning(layouts: readonly ArtworkLayoutItem[]): void {
  useEffect(() => {
    const ids = new Set<string>();
    for (const layout of layouts) collectLayerIds(layout.layers ?? [], ids);
    pruneLayerThumbnails(ids);
  }, [layouts]);
}
