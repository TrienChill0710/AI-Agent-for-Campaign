'use client';

import type React from 'react';
import PersonalizeToggleTab from '@/components/artwork/editor/panels/shared/personalize/PersonalizeToggleTab';
import { useSelectedLayerApply } from '@/hooks/artwork/editor/useSelectedLayerApply';
import { setWordcloudPersonalize } from '@makeit-pod/core/artwork/layers/wordcloud/commands';
import { WORDCLOUD_KIND } from '@makeit-pod/core/artwork/layers/wordcloud/schema';

/**
 * Seller switch for "buyers type their own words" (Figma 16554:287710); stored in
 * `wordcloud.personalize.enabled` (default on). One toggle is one undo step.
 */
export default function WordcloudPersonalizeTab(): React.ReactElement | null {
  const { layer, apply } = useSelectedLayerApply(WORDCLOUD_KIND);
  if (!layer) return null;

  return (
    <PersonalizeToggleTab
      title='Personalize text'
      description='Buyers can enter the words they want'
      enabled={layer.wordcloud.personalize.enabled}
      onChange={(enabled) => apply((current) => setWordcloudPersonalize(current, enabled))}
      offText="Buyers can't customize their word cloud"
      turnOnLabel='Personalize word cloud'
    />
  );
}
