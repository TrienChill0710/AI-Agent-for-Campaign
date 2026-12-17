'use client';

import {
  type ArtworkVectorLayer,
  isArtworkVectorLayer,
} from '@makeit-pod/core/artwork/layers/vector/schema';
import { resolveMediaLayerKind } from '@makeit-pod/core/artwork/queries/mediaLayerKind';
import { useSelectedArtworkLayerOfKind } from './useSelectedArtworkLayerOfKind';

export type VectorLayerKind = 'vector' | 'placeholder' | 'dynamic-vector';

export type SelectedVectorLayerResult = {
  selectedLayoutId: string | null;
  selectedLayer: ArtworkVectorLayer | null;
  kind: VectorLayerKind;
};

function resolveVectorLayerKind(layer: ArtworkVectorLayer | null): VectorLayerKind {
  return resolveMediaLayerKind(layer?.config as Record<string, unknown> | undefined, {
    plain: 'vector',
    placeholder: 'placeholder',
    dynamic: 'dynamic-vector',
  });
}

export function useSelectedVectorLayer(): SelectedVectorLayerResult {
  const { selectedLayoutId, selectedLayer } = useSelectedArtworkLayerOfKind(isArtworkVectorLayer);
  return {
    selectedLayoutId,
    selectedLayer,
    kind: resolveVectorLayerKind(selectedLayer),
  };
}
