'use client';

import CardImage from '@/components/assets/CardImage';

export const TRANSPARENT_BACKDROP = {
  backgroundImage:
    'repeating-conic-gradient(var(--background-neutral-light) 0% 25%, var(--background-common-surface) 0% 50%)',
  backgroundSize: '24px 24px',
};

interface AssetThumbnailProps {
  image?: string;
  name: string;
}

export default function AssetThumbnail({ image, name }: AssetThumbnailProps) {
  if (!image) {
    return (
      <span
        className='absolute inset-0 rounded-2xl inset-ring-1 inset-ring-(--border-neutral-light)'
        style={TRANSPARENT_BACKDROP}
        role='img'
        aria-label={`${name} has no thumbnail`}
      />
    );
  }

  return (
    <span className='absolute inset-0 flex items-center justify-center'>
      <span className='relative size-27'>
        <CardImage src={image} alt='' fill sizes='202px' className='object-contain' />
      </span>
    </span>
  );
}
