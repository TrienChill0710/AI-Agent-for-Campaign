'use client';

import type React from 'react';
import OnboardingSidePanel from '@/components/artwork/editor/onboarding/OnboardingSidePanel';
import SharedLayerAnimation from '@/components/artwork/editor/onboarding/SharedLayerAnimation';
import { SHARED_LAYER_TUTORIAL_URL } from '@/constants/artwork.constants';

export interface SharedLayerOnboardingPanelProps {
  onGotIt: () => void;
  onDismissForSession: () => void;
}

export default function SharedLayerOnboardingPanel({
  onGotIt,
  onDismissForSession,
}: SharedLayerOnboardingPanelProps): React.ReactElement | null {
  return (
    <OnboardingSidePanel
      ariaLabel='Shared layer onboarding'
      title='Share layers'
      description={
        <>
          One layer used across multiple layouts, with the{' '}
          <span className='t14-semibold text-(--content-neutral-strong)'>same personalization</span>{' '}
          settings everywhere
        </>
      }
      animation={<SharedLayerAnimation className='aspect-367/644 max-h-full w-full' />}
      tutorialUrl={SHARED_LAYER_TUTORIAL_URL}
      onGotIt={onGotIt}
      onDismissForSession={onDismissForSession}
    />
  );
}
