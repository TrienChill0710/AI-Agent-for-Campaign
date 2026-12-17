'use client';

import type React from 'react';
import animationData from '@/assets/animations/add-layout-animation.json';
import OnboardingLottiePlayer from '@/components/artwork/editor/onboarding/OnboardingLottiePlayer';

type AddLayoutAnimationLottieProps = {
  className?: string;
};

export default function AddLayoutAnimationLottie({
  className,
}: AddLayoutAnimationLottieProps): React.ReactElement {
  return <OnboardingLottiePlayer animationData={animationData} className={className} />;
}
