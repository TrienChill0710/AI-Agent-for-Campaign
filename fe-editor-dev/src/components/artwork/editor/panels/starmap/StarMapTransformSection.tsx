'use client';

import type React from 'react';
import ArtworkLayerTransformSection from '@/components/artwork/editor/panels/shared/LayerTransformSection';
import { useSelectedLayer } from '@/hooks/artwork/editor/useSelectedLayer';
import { useSelectedArtworkTransformLayer } from '@/hooks/artwork/editor/useSelectedArtworkTransformLayer';

export default function StarMapTransformSection(): React.ReactElement {
  const { selectedLayoutId, selectedLayer: selectedStarMapLayer } = useSelectedLayer('starmap');
  const { selectedLayoutId: transformLayoutId, selectedTransformLayer } =
    useSelectedArtworkTransformLayer(selectedLayoutId, selectedStarMapLayer);
  return (
    <ArtworkLayerTransformSection layoutId={transformLayoutId} layer={selectedTransformLayer} />
  );
}
