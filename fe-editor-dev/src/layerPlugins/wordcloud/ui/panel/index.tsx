'use client';

import type React from 'react';
import { WORDCLOUD_KIND, WORDCLOUD_LABEL } from '@makeit-pod/core/artwork/layers/wordcloud/schema';
import AppearancesSection from '@/components/artwork/editor/panels/shared/AppearancesSection';
import ArtworkTransformSection from '@/components/artwork/editor/panels/shared/MultiTransformSection';
import PropertyPanelShell from '@/components/artwork/editor/panels/shared/PropertyPanelShell';
import { useArtworkPropertySelection } from '@/hooks/artwork/editor/useArtworkPropertySelection';
import WordcloudDesignTab from './WordcloudDesignTab';
import WordcloudPersonalizeTab from './WordcloudPersonalizeTab';

/** The Word Cloud property panel: Design and Personalize tabs. */
export default function WordcloudPropertyPanel(): React.ReactElement {
  const { isMulti, commonKind } = useArtworkPropertySelection();

  return (
    <PropertyPanelShell
      title={WORDCLOUD_LABEL}
      ariaLabel={`${WORDCLOUD_LABEL} properties`}
      isMulti={isMulti && commonKind === WORDCLOUD_KIND}
      designTab={<WordcloudDesignTab />}
      multiDesignTab={
        <>
          <ArtworkTransformSection />
          <AppearancesSection />
        </>
      }
      personalizeTab={<WordcloudPersonalizeTab />}
    />
  );
}
