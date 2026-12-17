'use client';

import type React from 'react';
import ArtworkTransformSection from '@/components/artwork/editor/panels/shared/MultiTransformSection';
import PropertyPanelShell from '@/components/artwork/editor/panels/shared/PropertyPanelShell';
import { useArtworkPropertySelection } from '@/hooks/artwork/editor/useArtworkPropertySelection';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import { MOONPHASE_LABEL } from '../../data/defaults';
import MoonphaseDesignTab from './MoonphaseDesignTab';
import MoonphaseFailedUploads from './MoonphaseFailedUploads';
import MoonphasePersonalizeTab from './MoonphasePersonalizeTab';

export default function MoonphasePropertyPanel(): React.ReactElement {
  const { isMulti, commonKind } = useArtworkPropertySelection();
  const setPanelDismissed = useArtworkEditorStore((s) => s.setTextPanelDismissed);

  return (
    <>
      <PropertyPanelShell
        title={MOONPHASE_LABEL}
        ariaLabel='Moonphase properties'
        isMulti={isMulti && commonKind === 'moonphase'}
        designTab={<MoonphaseDesignTab />}
        multiDesignTab={<ArtworkTransformSection />}
        onClose={() => setPanelDismissed(true)}
        personalizeTab={<MoonphasePersonalizeTab />}
      />
      <MoonphaseFailedUploads />
    </>
  );
}
