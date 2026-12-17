'use client';

import type React from 'react';
import { SectionDivider } from '@/components/artwork/editor/panels/shared';
import ArtworkLayerTransformSection from '@/components/artwork/editor/panels/shared/LayerTransformSection';
import { useSelectedArtworkTransformLayer } from '@/hooks/artwork/editor/useSelectedArtworkTransformLayer';
import { patchMoonphaseDate } from '../../data/commands';
import { useMoonphaseLayerActions } from '../useMoonphaseLayerActions';
import MoonphaseDateField from './MoonphaseDateField';

export default function MoonphaseDesignTab(): React.ReactElement | null {
  const { layoutId, layer, apply } = useMoonphaseLayerActions();
  const { selectedLayoutId, selectedTransformLayer } = useSelectedArtworkTransformLayer(
    layoutId,
    layer,
  );
  if (!layer || !layoutId) return null;

  return (
    <>
      <ArtworkLayerTransformSection
        layoutId={selectedLayoutId}
        layer={selectedTransformLayer}
        fixedAspectRatio={1}
      />
      <SectionDivider />
      <MoonphaseDateField
        key={layer.id}
        value={layer.moonphase.date}
        onChange={(date) => apply((current) => patchMoonphaseDate(current, date))}
      />
    </>
  );
}
