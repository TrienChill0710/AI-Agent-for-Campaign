'use client';

import type React from 'react';
import PersonalizeEmptyState from './PersonalizeEmptyState';
import PersonalizeHeader from './PersonalizeHeader';
import PersonalizeSection, { PersonalizeTabBody } from './PersonalizeSection';

interface PersonalizeToggleTabProps {
  title: string;
  description: string;
  enabled: boolean;
  onChange: (enabled: boolean) => void;
  /** Off-state message, e.g. "Buyers can't customize their word search". */
  offText: string;
  /** Off-state button turning it back on. */
  turnOnLabel: string;
}

/**
 * A Personalize tab that is a single seller switch (Word Search, Word Cloud). The toggle row
 * stays visible when off (showing OFF); the empty state below is the off-state message and
 * offers a way back on.
 */
export default function PersonalizeToggleTab({
  title,
  description,
  enabled,
  onChange,
  offText,
  turnOnLabel,
}: PersonalizeToggleTabProps): React.ReactElement {
  return (
    <PersonalizeTabBody>
      <PersonalizeSection flushTop>
        <PersonalizeHeader
          title={title}
          description={description}
          isSelected={enabled}
          onChange={onChange}
        />
      </PersonalizeSection>
      {enabled ? null : (
        <PersonalizeEmptyState
          topPadding='tight'
          text={offText}
          actionLabel={turnOnLabel}
          onPress={() => onChange(true)}
        />
      )}
    </PersonalizeTabBody>
  );
}
