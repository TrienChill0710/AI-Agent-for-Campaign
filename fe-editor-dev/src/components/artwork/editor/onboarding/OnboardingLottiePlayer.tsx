'use client';

import { LottieLight } from 'lottie-react';
import type React from 'react';
import { useState } from 'react';

type OnboardingLottiePlayerProps = {
  animationData: object;
  className?: string;
};

export default function OnboardingLottiePlayer({
  animationData,
  className,
}: OnboardingLottiePlayerProps): React.ReactElement {
  const [src] = useState(() => structuredClone(animationData));

  return (
    <LottieLight
      src={src}
      autoplay
      loop
      className={className}
      rendererSettings={{ preserveAspectRatio: 'xMidYMin meet' }}
    />
  );
}
