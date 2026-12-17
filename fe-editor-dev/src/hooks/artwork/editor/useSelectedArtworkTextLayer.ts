'use client';

import {
  type ArtworkTextLayer,
  isArtworkTextLayer,
} from '@makeit-pod/core/artwork/layers/text/schema';
import { useSelectedArtworkLayerOfKind } from './useSelectedArtworkLayerOfKind';

type SelectedArtworkTextLayerResult = {
  selectedLayoutId: string | null;
  selectedTextLayer: ArtworkTextLayer | null;
};

export function useSelectedArtworkTextLayer(): SelectedArtworkTextLayerResult {
  const { selectedLayoutId, selectedLayer } = useSelectedArtworkLayerOfKind(isArtworkTextLayer);
  return { selectedLayoutId, selectedTextLayer: selectedLayer };
}
