'use client';

import type React from 'react';
import AppearancesSection from '@/components/artwork/editor/panels/shared/AppearancesSection';
import ArtworkTransformSection from '@/components/artwork/editor/panels/shared/MultiTransformSection';
import { StarMapDivider, StarMapSkyBackgroundSection } from './StarMapLayerSections';
import { useStarMapUpdate } from './useStarMapUpdate';

export default function StarMapMultiDesignTab(): React.ReactElement {
  const target = useStarMapUpdate();
  return (
    <>
      <ArtworkTransformSection />
      <AppearancesSection />
      <StarMapDivider />
      <StarMapSkyBackgroundSection target={target} />
    </>
  );
}
