'use client';

import type React from 'react';
import AppearancesSection from '@/components/artwork/editor/panels/shared/AppearancesSection';
import ArtworkTransformSection from '@/components/artwork/editor/panels/shared/MultiTransformSection';
import PropertyPanelShell from '@/components/artwork/editor/panels/shared/PropertyPanelShell';
import { useArtworkPropertySelection } from '@/hooks/artwork/editor/useArtworkPropertySelection';
import WordsearchDesignTab from './WordsearchDesignTab';
import WordsearchPersonalizeTab from './WordsearchPersonalizeTab';

/** The Word Search property panel; its buyer preview is the layer UI's `personalize` slot. */
export default function WordsearchPropertyPanel(): React.ReactElement {
  const { isMulti, commonKind } = useArtworkPropertySelection();

  return (
    <PropertyPanelShell
      title='Word Search'
      ariaLabel='Word Search properties'
      isMulti={isMulti && commonKind === 'wordsearch'}
      designTab={<WordsearchDesignTab />}
      multiDesignTab={
        <>
          <ArtworkTransformSection />
          <AppearancesSection />
        </>
      }
      personalizeTab={<WordsearchPersonalizeTab />}
    />
  );
}
