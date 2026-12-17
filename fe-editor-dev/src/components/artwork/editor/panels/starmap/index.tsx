'use client';

import type React from 'react';
import PropertyPanelShell from '@/components/artwork/editor/panels/shared/PropertyPanelShell';
import StarMapDesignTab from './StarMapDesignTab';
import StarMapMultiDesignTab from './StarMapMultiDesignTab';
import StarMapPersonalizeTab from './StarMapPersonalizeTab';
import { useArtworkPropertySelection } from '@/hooks/artwork/editor/useArtworkPropertySelection';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';

export default function StarMapPropertyPanel(): React.ReactElement {
  const { isMulti, commonKind } = useArtworkPropertySelection();
  const setPanelDismissed = useArtworkEditorStore((s) => s.setTextPanelDismissed);

  return (
    <PropertyPanelShell
      title='Starmap'
      ariaLabel='Starmap properties'
      isMulti={isMulti && commonKind === 'starmap'}
      onClose={() => setPanelDismissed(true)}
      widthClassName='w-65'
      insetBorder
      designTab={<StarMapDesignTab />}
      multiDesignTab={<StarMapMultiDesignTab />}
      personalizeTab={<StarMapPersonalizeTab />}
    />
  );
}
