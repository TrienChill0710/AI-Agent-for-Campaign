'use client';

import type React from 'react';
import ArtworkLayerTransformSection from '@/components/artwork/editor/panels/shared/LayerTransformSection';
import { useSelectedLayer } from '@/hooks/artwork/editor/useSelectedLayer';
import { useSelectedArtworkTransformLayer } from '@/hooks/artwork/editor/useSelectedArtworkTransformLayer';

export default function CrosswordTransformSection(): React.ReactElement {
  const { selectedLayoutId, selectedLayer: selectedCrosswordLayer } = useSelectedLayer('crossword');
  const { selectedLayoutId: transformLayoutId, selectedTransformLayer } =
    useSelectedArtworkTransformLayer(selectedLayoutId, selectedCrosswordLayer);
  return (
    <ArtworkLayerTransformSection layoutId={transformLayoutId} layer={selectedTransformLayer} />
  );
}
