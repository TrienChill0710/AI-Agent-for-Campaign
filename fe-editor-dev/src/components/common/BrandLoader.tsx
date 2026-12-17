'use client';

import { LottieLight } from 'lottie-react';
import rawAnimation from '@/assets/animations/loading.json';

const animationData = {
  ...rawAnimation,
  layers: rawAnimation.layers.filter((layer) => layer.ty !== 4),
};

interface BrandLoaderProps {
  label?: string;
}

export default function BrandLoader({ label = 'Loading' }: BrandLoaderProps) {
  return (
    <div
      role='status'
      aria-label={label}
      className='fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-(--background-common-canvas)'
    >
      <LottieLight
        src={animationData}
        autoplay
        loop
        aria-hidden='true'
        className='w-full max-w-141'
        rendererSettings={{ preserveAspectRatio: 'xMidYMid meet' }}
      />
    </div>
  );
}
