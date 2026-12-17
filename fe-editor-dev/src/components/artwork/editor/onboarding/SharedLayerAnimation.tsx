'use client';

import dynamic from 'next/dynamic';

const SharedLayerAnimation = dynamic(
  () => import('@/components/artwork/editor/onboarding/SharedLayerAnimationLottie'),
  { ssr: false },
);

export default SharedLayerAnimation;
