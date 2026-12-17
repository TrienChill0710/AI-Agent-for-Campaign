'use client';

import { LottieLight } from 'lottie-react';
import floatingUploadIcon from '@/assets/animations/floating-upload-icon.json';

export default function AssetDropIcon() {
  return (
    <LottieLight
      src={floatingUploadIcon}
      autoplay
      loop
      aria-hidden='true'
      className='size-full'
      rendererSettings={{ preserveAspectRatio: 'xMidYMid meet' }}
    />
  );
}
