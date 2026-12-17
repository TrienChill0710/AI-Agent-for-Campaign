'use client';

import type React from 'react';
import { SectionDivider } from '@/components/artwork/editor/panels/shared';
import AdjustColorSection from '@/components/artwork/editor/panels/shared/personalize/AdjustColorSection';
import DynamicMediaPersonalizeTab, {
  type DynamicMediaPersonalizeCopy,
} from '@/components/artwork/editor/panels/shared/personalize/DynamicMediaPersonalizeTab';
import { useSelectedVectorLayer } from '@/hooks/artwork/editor/useSelectedVectorLayer';

const COPY: DynamicMediaPersonalizeCopy = {
  title: 'Personalize vector',
  description: 'Set up how Buyers can customize their upload vector',
  sourcesLabel: 'Vector sources',
  emptyText: 'Choose a vector from your library to start personalizing.',
  emptyAction: 'Choose vectors',
};

export default function DynamicVectorPersonalizeTab(): React.ReactElement | null {
  const { selectedLayoutId, selectedLayer } = useSelectedVectorLayer();
  return (
    <DynamicMediaPersonalizeTab
      selectedLayoutId={selectedLayoutId}
      selectedLayer={selectedLayer}
      assetType='vector'
      chooserKind='vector'
      copy={COPY}
    >
      <SectionDivider />
      <AdjustColorSection selectedLayoutId={selectedLayoutId} selectedLayer={selectedLayer} />
    </DynamicMediaPersonalizeTab>
  );
}
