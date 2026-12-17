'use client';

import type React from 'react';
import AppearancesSection from '@/components/artwork/editor/panels/shared/AppearancesSection';
import StarMapTransformSection from './StarMapTransformSection';
import {
  StarMapDivider,
  StarMapElementSections,
  StarMapSkyBackgroundSection,
} from './StarMapLayerSections';
import { useStarMapUpdate } from './useStarMapUpdate';

export default function StarMapDesignTab(): React.ReactElement {
  const target = useStarMapUpdate();
  return (
    <>
      <StarMapTransformSection />
      <AppearancesSection />
      <StarMapDivider />
      <StarMapSkyBackgroundSection target={target} />
      <StarMapDivider />
      <StarMapElementSections target={target} />
    </>
  );
}
