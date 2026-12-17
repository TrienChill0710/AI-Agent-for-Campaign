'use client';

import type React from 'react';
import DynamicMediaPersonalizeTab, {
  type DynamicMediaPersonalizeCopy,
} from '@/components/artwork/editor/panels/shared/personalize/DynamicMediaPersonalizeTab';
import { useSelectedImageLayer } from '@/hooks/artwork/editor/useSelectedImageLayer';

const COPY: DynamicMediaPersonalizeCopy = {
  title: 'Personalize image',
  description: 'Set up how Buyers can customize this clipart',
  sourcesLabel: 'Clipart sources',
  emptyText: 'Choose a clipart from your library to start personalizing.',
  emptyAction: 'Choose images',
};

export default function DynamicImagePersonalizeTab(): React.ReactElement | null {
  const { selectedLayoutId, selectedLayer } = useSelectedImageLayer();
  return (
    <DynamicMediaPersonalizeTab
      selectedLayoutId={selectedLayoutId}
      selectedLayer={selectedLayer}
      assetType='clipart'
      chooserKind='image'
      copy={COPY}
    />
  );
}
