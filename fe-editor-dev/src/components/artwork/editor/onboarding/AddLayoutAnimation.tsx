'use client';

import dynamic from 'next/dynamic';

const AddLayoutAnimation = dynamic(
  () => import('@/components/artwork/editor/onboarding/AddLayoutAnimationLottie'),
  { ssr: false },
);

export default AddLayoutAnimation;
