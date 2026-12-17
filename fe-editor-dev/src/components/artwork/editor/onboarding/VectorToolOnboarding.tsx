'use client';

import type React from 'react';
import TutorialPopover from '@/components/mockup/editor/layout/TutorialPopover';
import {
  DynamicVectorIllustration,
  VectorPlaceholderIllustration,
} from '@/components/artwork/editor/onboarding/VectorOnboardingIllustrations';
import type { VectorToolOnboardingKind } from '@/hooks/artwork/editor/useVectorToolOnboarding';

export type VectorToolOnboardingProps = {
  variant?: VectorToolOnboardingKind;
  tutorialUrl?: string;
  onDismiss: () => void;
};

const COPY: Record<VectorToolOnboardingKind, { title: string; description: string }> = {
  'dynamic-vector': {
    title: 'Dynamic vector',
    description:
      'Let shoppers choose from preset vectors. If there’s only one option, it will be shown automatically.',
  },
  placeholder: {
    title: 'Vector placeholder',
    description: 'Use a Vector Placeholder when you want shoppers to upload their own Vector/SVG.',
  },
};

export default function VectorToolOnboarding({
  variant = 'placeholder',
  tutorialUrl,
  onDismiss,
}: VectorToolOnboardingProps): React.ReactElement {
  const { title, description } = COPY[variant];

  return (
    <TutorialPopover
      title={title}
      description={description}
      arrowDirection='left'
      preview={
        variant === 'dynamic-vector' ? (
          <DynamicVectorIllustration />
        ) : (
          <VectorPlaceholderIllustration />
        )
      }
      onViewTutorial={
        tutorialUrl ? () => window.open(tutorialUrl, '_blank', 'noopener,noreferrer') : undefined
      }
      onGotIt={onDismiss}
    />
  );
}
