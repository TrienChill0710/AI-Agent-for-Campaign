'use client';

import type React from 'react';
import PropertyPanelShell from '@/components/artwork/editor/panels/shared/PropertyPanelShell';
import CrosswordDesignTab from './CrosswordDesignTab';
import CrosswordMultiDesignTab from './CrosswordMultiDesignTab';
import CrosswordPersonalizeTab from './CrosswordPersonalizeTab';
import { useArtworkPropertySelection } from '@/hooks/artwork/editor/useArtworkPropertySelection';

export default function CrosswordPropertyPanel(): React.ReactElement {
  const { isMulti, commonKind } = useArtworkPropertySelection();

  return (
    <PropertyPanelShell
      title='Crossword'
      ariaLabel='Crossword properties'
      isMulti={isMulti && commonKind === 'crossword'}
      designTab={<CrosswordDesignTab />}
      multiDesignTab={<CrosswordMultiDesignTab />}
      personalizeTab={<CrosswordPersonalizeTab />}
    />
  );
}
