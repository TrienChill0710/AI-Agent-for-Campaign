'use client';

import dynamic from 'next/dynamic';

const CanvasFallback = () => (
  <div className='absolute inset-0 flex items-center justify-center bg-(--background-common-canvas)'>
    <div className='h-8 w-8 animate-spin rounded-full border-4 border-(--border-neutral-medium) border-t-transparent' />
  </div>
);

export const CampaignArtworkCanvasLoader = dynamic(() => import('./CampaignArtworkCanvas'), {
  ssr: false,
  loading: CanvasFallback,
});
