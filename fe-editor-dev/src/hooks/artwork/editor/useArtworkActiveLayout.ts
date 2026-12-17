'use client';

import { useMemo } from 'react';

import type {
  ArtworkLayoutItem,
  ArtworkPersistedLayer,
} from '@makeit-pod/core/artwork/model/layout';
import { isArtworkObjectLayer } from '@makeit-pod/core/artwork/layers/object/schema';

function layerTreeContainsId(layer: ArtworkPersistedLayer, layerId: string): boolean {
  if ('id' in layer && typeof layer.id === 'string' && layer.id === layerId) return true;
  if ('clientId' in layer && typeof layer.clientId === 'string' && layer.clientId === layerId) {
    return true;
  }
  if (isArtworkObjectLayer(layer)) {
    return layer.layers.some((child) => layerTreeContainsId(child, layerId));
  }
  return false;
}

export function findLayoutContainingLayer(
  layouts: readonly ArtworkLayoutItem[],
  layerId: string | null,
): ArtworkLayoutItem | null {
  if (!layerId) return null;
  for (const layout of layouts) {
    if (layout.layers?.some((l) => layerTreeContainsId(l, layerId))) return layout;
  }
  return null;
}

export function useArtworkActiveLayout(
  layouts: readonly ArtworkLayoutItem[],
  primarySelectedLayerId: string | null,
): ArtworkLayoutItem | null {
  return useMemo(
    () => findLayoutContainingLayer(layouts, primarySelectedLayerId),
    [layouts, primarySelectedLayerId],
  );
}
