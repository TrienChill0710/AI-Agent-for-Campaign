'use client';

import type React from 'react';
import PropertyPanelShell from '@/components/artwork/editor/panels/shared/PropertyPanelShell';
import TextDesignTab from './TextDesignTab';
import MultiDesignTab from './MultiDesignTab';
import PersonalizeTab from './personalize/PersonalizeTab';
import { useArtworkPropertySelection } from '@/hooks/artwork/editor/useArtworkPropertySelection';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';

export default function TextPropertyPanel(): React.ReactElement {
  const { isMulti, commonKind } = useArtworkPropertySelection();
  const setTextPanelDismissed = useArtworkEditorStore((s) => s.setTextPanelDismissed);

  return (
    <PropertyPanelShell
      title='Text'
      ariaLabel='Text properties'
      isMulti={isMulti && commonKind === 'text'}
      onClose={() => setTextPanelDismissed(true)}
      widthClassName='panel-width-260'
      designTab={<TextDesignTab />}
      multiDesignTab={<MultiDesignTab />}
      personalizeTab={<PersonalizeTab />}
    />
  );
}
