'use client';

import type React from 'react';
import AppearancesSection from '@/components/artwork/editor/panels/shared/AppearancesSection';
import ArtworkLayerTransformSection from '@/components/artwork/editor/panels/shared/LayerTransformSection';
import { useSelectedImageLayer } from '@/hooks/artwork/editor/useSelectedImageLayer';

export default function ImageDesignTab(): React.ReactElement {
  const { selectedLayoutId, selectedLayer } = useSelectedImageLayer();

  return (
    <>
      <ArtworkLayerTransformSection layoutId={selectedLayoutId} layer={selectedLayer} />
      <AppearancesSection />
    </>
  );
}
