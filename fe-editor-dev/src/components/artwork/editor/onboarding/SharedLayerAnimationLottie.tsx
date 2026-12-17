'use client';

import type React from 'react';
import animationData from '@/assets/animations/share-layer-animation.json';
import OnboardingLottiePlayer from '@/components/artwork/editor/onboarding/OnboardingLottiePlayer';

type SharedLayerAnimationLottieProps = {
  className?: string;
};

export default function SharedLayerAnimationLottie({
  className,
}: SharedLayerAnimationLottieProps): React.ReactElement {
  return <OnboardingLottiePlayer animationData={animationData} className={className} />;
}
