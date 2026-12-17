'use client';

import type React from 'react';
import { PROPERTY_PANEL_ASIDE_CLASS } from '@/components/artwork/editor/panels/shared/PropertyPanelShell';
import AppearancesSection from '@/components/artwork/editor/panels/shared/AppearancesSection';
import ArtworkTransformSection from '@/components/artwork/editor/panels/shared/MultiTransformSection';

export default function MultiSelectionPropertyPanel(): React.ReactElement {
  return (
    <aside
      className={PROPERTY_PANEL_ASIDE_CLASS}
      data-panel
      aria-label='Multiple selection properties'
    >
      <div className='px-4 pb-4 pt-5'>
        <p className='t12-semibold text-(--content-neutral-medium)'>Layers</p>
      </div>

      <div className='flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto pb-4'>
        <ArtworkTransformSection />
        <AppearancesSection />
      </div>
    </aside>
  );
}
