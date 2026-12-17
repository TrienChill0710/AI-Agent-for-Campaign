'use client';

import type { ArtworkPersistedLayer } from '@makeit-pod/core/artwork/model/layout';
import type { ArtworkLayerKindMap } from '@makeit-pod/core/artwork/plugin/kinds';
import { artworkLayerSet } from '@/lib/artwork/layerSet';
import {
  type SelectedArtworkLayerResult,
  useSelectedArtworkLayerOfKind,
} from './useSelectedArtworkLayerOfKind';

const isNoLayer = (_layer: unknown): _layer is never => false;

/**
 * The selected layer when it is of `kind` (any kind of the layer set, plugin kinds
 * included), with its layout. A kind's property panel reads its layer through this.
 */
export function useSelectedLayer<K extends keyof ArtworkLayerKindMap>(
  kind: K,
): SelectedArtworkLayerResult<ArtworkLayerKindMap[K] & ArtworkPersistedLayer> {
  const isKind = (artworkLayerSet.byKind(kind)?.isLayer ?? isNoLayer) as (
    layer: unknown,
  ) => layer is ArtworkLayerKindMap[K] & ArtworkPersistedLayer;
  return useSelectedArtworkLayerOfKind(isKind);
}
