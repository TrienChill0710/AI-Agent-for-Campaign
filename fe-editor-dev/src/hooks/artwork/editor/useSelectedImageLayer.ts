'use client';

import {
  type ArtworkImageLayer,
  isArtworkImageLayer,
} from '@makeit-pod/core/artwork/layers/image/schema';
import { resolveMediaLayerKind } from '@makeit-pod/core/artwork/queries/mediaLayerKind';
import { useSelectedArtworkLayerOfKind } from './useSelectedArtworkLayerOfKind';

export type ImageLayerKind = 'image' | 'placeholder' | 'dynamic-image';

export type SelectedImageLayerResult = {
  selectedLayoutId: string | null;
  selectedLayer: ArtworkImageLayer | null;
  kind: ImageLayerKind;
};

function resolveImageLayerKind(layer: ArtworkImageLayer | null): ImageLayerKind {
  return resolveMediaLayerKind(layer?.config as Record<string, unknown> | undefined, {
    plain: 'image',
    placeholder: 'placeholder',
    dynamic: 'dynamic-image',
  });
}

export function useSelectedImageLayer(): SelectedImageLayerResult {
  const { selectedLayoutId, selectedLayer } = useSelectedArtworkLayerOfKind(isArtworkImageLayer);
  return {
    selectedLayoutId,
    selectedLayer,
    kind: resolveImageLayerKind(selectedLayer),
  };
}
