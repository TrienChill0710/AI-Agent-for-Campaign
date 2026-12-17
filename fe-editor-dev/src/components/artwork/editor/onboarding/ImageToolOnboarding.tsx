'use client';

import type React from 'react';
import TutorialPopover from '@/components/mockup/editor/layout/TutorialPopover';
import {
  DynamicImageIllustration,
  ImagePlaceholderIllustration,
} from '@/components/artwork/editor/onboarding/ImageOnboardingIllustrations';

export type ImageToolOnboardingVariant = 'dynamic-image' | 'placeholder';

export type ImageToolOnboardingProps = {
  variant?: ImageToolOnboardingVariant;
  tutorialUrl?: string;
  onDismiss: () => void;
};

const COPY: Record<ImageToolOnboardingVariant, { title: string; description: string }> = {
  'dynamic-image': {
    title: 'Dynamic image',
    description:
      'Let shoppers choose from preset images. If there’s only one option, it will be shown automatically.',
  },
  placeholder: {
    title: 'Image placeholder',
    description: 'Use an Image Placeholder when you want shoppers to upload their own image.',
  },
};

export default function ImageToolOnboarding({
  variant = 'placeholder',
  tutorialUrl,
  onDismiss,
}: ImageToolOnboardingProps): React.ReactElement {
  const { title, description } = COPY[variant];

  return (
    <TutorialPopover
      title={title}
      description={description}
      arrowDirection='left'
      preview={
        variant === 'dynamic-image' ? (
          <DynamicImageIllustration />
        ) : (
          <ImagePlaceholderIllustration />
        )
      }
      onViewTutorial={
        tutorialUrl ? () => window.open(tutorialUrl, '_blank', 'noopener,noreferrer') : undefined
      }
      onGotIt={onDismiss}
    />
  );
}
