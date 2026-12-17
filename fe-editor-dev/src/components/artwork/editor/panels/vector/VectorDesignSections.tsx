'use client';

import type React from 'react';
import ArtworkLayerTransformSection from '@/components/artwork/editor/panels/shared/LayerTransformSection';
import AppearancesSection from '@/components/artwork/editor/panels/shared/AppearancesSection';
import { PanelSection, SectionDivider } from '@/components/artwork/editor/panels/shared';
import VectorColorModeSection from './VectorColorModeSection';
import AddToMaskSection from '@/components/artwork/editor/panels/mask/AddToMaskSection';
import type { ArtworkObjectLayer } from '@makeit-pod/core/artwork/layers/object/schema';
import { findMaskGroupOfBaseLayer } from '@makeit-pod/core/artwork/layers/object/tree';
import { isSelectableArtworkLayer } from '@/lib/artwork/layerSet';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import { useSelectedVectorLayer } from '@/hooks/artwork/editor/useSelectedVectorLayer';

export default function VectorDesignSections(): React.ReactElement {
  const { selectedLayoutId, selectedLayer } = useSelectedVectorLayer();

  // US-12H: select Mask layer (vector là base của mask group) → hiện section "Add to mask"
  const maskGroup = (() => {
    if (!selectedLayoutId || !selectedLayer) return null;
    const layout = useArtworkEditorStore
      .getState()
      .layoutItems.find((l) => String(l.id) === String(selectedLayoutId));
    if (!layout) return null;
    const selectable = (layout.layers ?? []).filter(isSelectableArtworkLayer);
    return findMaskGroupOfBaseLayer(selectable, selectedLayer.id) as ArtworkObjectLayer | null;
  })();

  return (
    <>
      <ArtworkLayerTransformSection layoutId={selectedLayoutId} layer={selectedLayer} />
      <AppearancesSection />
      <SectionDivider />
      <VectorColorModeSection />
      {maskGroup && selectedLayoutId && (
        <>
          <SectionDivider />
          <PanelSection title='Add to mask'>
            <AddToMaskSection layoutId={selectedLayoutId} maskGroupId={maskGroup.id} />
          </PanelSection>
        </>
      )}
    </>
  );
}
