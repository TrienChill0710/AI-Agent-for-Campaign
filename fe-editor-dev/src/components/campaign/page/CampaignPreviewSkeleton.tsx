'use client';

import Shirt from '@/assets/images/campaign/shirt.svg';

const skeletonFillClass = 'bg-[#e9ebef]'; // design-allow-arbitrary: màu skeleton theo Figma product-preview

export const previewBlockClass = `${skeletonFillClass} flex items-center justify-center rounded-2xl`;

const SHIRT_VIEW_BOX = '0 0 263 243.645';

const skeletonBarClass = `${skeletonFillClass} rounded`;

const previewSwatchClass = `${skeletonFillClass} h-12 w-12 rounded-full`;

export default function CampaignPreviewSkeleton() {
  return (
    <div className='flex min-h-0 min-w-0 flex-1 flex-col gap-4 self-stretch overflow-y-auto px-12 pb-4'>
      <span className='t12-medium text-(--content-neutral-medium)'>Preview Your Campaign</span>
      <div className='flex items-start gap-6'>
        <div className='flex min-w-0 flex-1 flex-col gap-3'>
          <div className={`${previewBlockClass} aspect-square w-full`}>
            <Shirt viewBox={SHIRT_VIEW_BOX} className='h-auto w-3/5' aria-hidden='true' />
          </div>
          <div className='flex gap-3'>
            {Array.from({ length: 4 }, (_, index) => (
              <div key={index} className={`${previewBlockClass} aspect-square flex-1`}>
                <Shirt viewBox={SHIRT_VIEW_BOX} className='h-auto w-12' aria-hidden='true' />
              </div>
            ))}
          </div>
        </div>
        <div className='flex min-w-0 flex-1 flex-col gap-10'>
          <div className='flex flex-col gap-6'>
            <div className='flex flex-col gap-2.75'>
              <div className={skeletonBarClass} style={{ height: 24 }} />
              <div className={skeletonBarClass} style={{ height: 24, width: 313 }} />
            </div>
            <div className='flex flex-col gap-6'>
              <div className={skeletonBarClass} style={{ height: 20, width: 192 }} />
              <div className={skeletonBarClass} style={{ height: 16, width: 128 }} />
              <div className={skeletonBarClass} style={{ height: 16, width: 80 }} />
              <div className='flex gap-3'>
                <div className={previewSwatchClass} />
                <div className={previewSwatchClass} />
                <div className={previewSwatchClass} />
              </div>
            </div>
          </div>
          <div className={`${skeletonBarClass} h-14 w-full radius-10`} />
        </div>
      </div>
    </div>
  );
}
