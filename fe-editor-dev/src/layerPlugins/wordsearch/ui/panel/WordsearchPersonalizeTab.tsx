'use client';

import type React from 'react';
import PersonalizeToggleTab from '@/components/artwork/editor/panels/shared/personalize/PersonalizeToggleTab';
import { useWordsearchLayerActions } from '../useWordsearchLayerActions';

/**
 * Seller switch for "buyers type their own words"; stored in `wordsearch.personalize.enabled`
 * (default on). One `patch` is one undo step.
 */
export default function WordsearchPersonalizeTab(): React.ReactElement | null {
  const { layer, patch } = useWordsearchLayerActions();
  if (!layer) return null;

  return (
    <PersonalizeToggleTab
      title='Personalize text'
      description='Buyers can enter the words they want'
      enabled={layer.wordsearch.personalize.enabled}
      onChange={(enabled) => patch({ personalize: { enabled } })}
      offText="Buyers can't customize their word search"
      turnOnLabel='Personalize word search'
    />
  );
}
