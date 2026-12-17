'use client';

import type React from 'react';
import ArtworkLayerTransformSection from '@/components/artwork/editor/panels/shared/LayerTransformSection';
import { useSelectedArtworkTransformLayer } from '@/hooks/artwork/editor/useSelectedArtworkTransformLayer';
import { useSelectedLayer } from '@/hooks/artwork/editor/useSelectedLayer';

export default function QrcodeTransformSection(): React.ReactElement {
  const { selectedLayoutId, selectedLayer } = useSelectedLayer('qrcode');
  const { selectedLayoutId: transformLayoutId, selectedTransformLayer } =
    useSelectedArtworkTransformLayer(selectedLayoutId, selectedLayer);
  return (
    <ArtworkLayerTransformSection
      layoutId={transformLayoutId}
      layer={selectedTransformLayer}
      fixedAspectRatio={1}
    />
  );
}
