import {
  type ArtworkTextLayer,
  isArtworkTextLayer,
} from '@makeit-pod/core/artwork/layers/text/schema';
import type { SelectableArtworkLayer } from '@makeit-pod/core/artwork/layers/types';
import { isArtworkObjectLayer } from '@makeit-pod/core/artwork/layers/object/schema';

export type ArtworkTextEffectKind = 'stroke' | 'shadow' | 'pattern';

export type ArtworkTextEffectPreview = {
  stroke?: Partial<ArtworkTextLayer['stroke']>;
  shadow?: Partial<ArtworkTextLayer['shadow']>;
  pattern?: Partial<ArtworkTextLayer['pattern']>;
};

const previews = new Map<string, ArtworkTextEffectPreview>();
const listeners = new Map<string, Set<() => void>>();
const anyListeners = new Set<() => void>();
let version = 0;

function emit(layerId: string): void {
  version += 1;
  for (const listener of listeners.get(layerId) ?? []) listener();
  for (const listener of anyListeners) listener();
}

export function getTextEffectPreview(layerId: string): ArtworkTextEffectPreview | null {
  return previews.get(layerId) ?? null;
}

export function getTextEffectPreviewVersion(): number {
  return version;
}

export function subscribeAnyTextEffectPreview(listener: () => void): () => void {
  anyListeners.add(listener);
  return () => {
    anyListeners.delete(listener);
  };
}

export function withTextEffectPreview<T extends SelectableArtworkLayer>(layer: T): T {
  if (isArtworkObjectLayer(layer)) {
    let changed = false;
    const children = layer.layers.map((child) => {
      const next = withTextEffectPreview(child);
      if (next !== child) changed = true;
      return next;
    });
    return changed ? ({ ...layer, layers: children } as T) : layer;
  }

  if (!isArtworkTextLayer(layer)) return layer;
  const preview = previews.get(layer.id);
  if (!preview) return layer;

  return {
    ...layer,
    stroke: preview.stroke ? { ...layer.stroke, ...preview.stroke } : layer.stroke,
    shadow: preview.shadow ? { ...layer.shadow, ...preview.shadow } : layer.shadow,
    pattern: preview.pattern ? { ...layer.pattern, ...preview.pattern } : layer.pattern,
  } as T;
}

export function subscribeTextEffectPreview(layerId: string, listener: () => void): () => void {
  const layerListeners = listeners.get(layerId) ?? new Set<() => void>();
  layerListeners.add(listener);
  listeners.set(layerId, layerListeners);

  return () => {
    layerListeners.delete(listener);
    if (layerListeners.size === 0) listeners.delete(layerId);
  };
}

export function updateTextEffectPreview(
  layerId: string,
  kind: ArtworkTextEffectKind,
  patch: object,
): void {
  const current = previews.get(layerId) ?? {};
  const next = { ...current };
  if (kind === 'stroke') {
    next.stroke = { ...current.stroke, ...patch } as Partial<ArtworkTextLayer['stroke']>;
  } else if (kind === 'shadow') {
    next.shadow = { ...current.shadow, ...patch } as Partial<ArtworkTextLayer['shadow']>;
  } else {
    next.pattern = { ...current.pattern, ...patch } as Partial<ArtworkTextLayer['pattern']>;
  }
  previews.set(layerId, next);
  emit(layerId);
}

export function clearTextEffectPreview(layerId: string, kind: ArtworkTextEffectKind): void {
  const current = previews.get(layerId);
  if (!current?.[kind]) return;

  const next = { ...current };
  delete next[kind];
  if (Object.keys(next).length === 0) previews.delete(layerId);
  else previews.set(layerId, next);
  emit(layerId);
}
