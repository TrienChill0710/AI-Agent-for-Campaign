'use client';

import type React from 'react';
import AddLayoutAnimation from '@/components/artwork/editor/onboarding/AddLayoutAnimation';
import OnboardingSidePanel from '@/components/artwork/editor/onboarding/OnboardingSidePanel';
import { ADD_LAYOUT_TUTORIAL_URL } from '@/constants/artwork.constants';
import { useAddLayoutOnboardingStore } from '@/stores/addLayoutOnboardingStore';

export default function AddLayoutOnboardingPanel(): React.ReactElement | null {
  const gotIt = useAddLayoutOnboardingStore((state) => state.gotIt);
  const dismissForSession = useAddLayoutOnboardingStore((state) => state.dismissForSession);

  return (
    <OnboardingSidePanel
      ariaLabel='Add layout onboarding'
      title='Add layout'
      description='Add layouts to offer different versions of your design. Each layout becomes an option so your buyer can choose.'
      animation={<AddLayoutAnimation className='aspect-367/632 max-h-full w-full' />}
      tutorialUrl={ADD_LAYOUT_TUTORIAL_URL}
      onGotIt={gotIt}
      onDismissForSession={dismissForSession}
    />
  );
}
