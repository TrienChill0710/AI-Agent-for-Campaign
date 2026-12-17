'use client';

import type Konva from 'konva';
import { useSyncExternalStore } from 'react';

export type LayerShimmerSource = {
  key: string;
  node: Konva.Node;
  width: number;
  height: number;
};

const sources = new Map<string, LayerShimmerSource>();
const listeners = new Set<() => void>();
const EMPTY: LayerShimmerSource[] = [];

let snapshot: LayerShimmerSource[] = EMPTY;

function emit(): void {
  snapshot = Array.from(sources.values());
  for (const listener of listeners) listener();
}

export function registerLayerShimmer(source: LayerShimmerSource): () => void {
  sources.set(source.key, source);
  emit();
  return () => {
    if (sources.get(source.key) !== source) return;
    sources.delete(source.key);
    emit();
  };
}

export function useLayerShimmerSources(): LayerShimmerSource[] {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => snapshot,
    () => EMPTY,
  );
}
