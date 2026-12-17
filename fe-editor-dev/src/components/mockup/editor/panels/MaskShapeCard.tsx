'use client';

import Image, { type StaticImageData } from 'next/image';
import type React from 'react';
import { useState } from 'react';
import Button from '@/components/system/Button/Button';

interface MaskShapeCardProps {
  image: StaticImageData | string;
  name: string;
  isActive?: boolean;
  onApply?: () => void;
  onHoverStart?: () => void;
  onHoverEnd?: () => void;
}

export const MaskShapeCard: React.FC<MaskShapeCardProps> = ({
  image,
  name,
  isActive,
  onApply,
  onHoverStart,
  onHoverEnd,
}) => {
  const [isHovered, setIsHovered] = useState(false);

  return (
    <div
      data-mask-card
      className={`relative w-27.5 h-27.5 rounded-lg p-3 cursor-pointer overflow-hidden ${isActive ? 'ring-2 ring-(--border-primary-default)' : ''}`}
      onMouseEnter={() => {
        setIsHovered(true);
        onHoverStart?.();
      }}
      onMouseLeave={() => {
        setIsHovered(false);
        onHoverEnd?.();
      }}
    >
      {/* Mask shape image */}
      <div className='w-full h-full flex items-center justify-center'>
        <Image src={image} alt={name} width={86} height={86} className='object-contain' />
      </div>

      {/* Hover overlay */}
      {isHovered && (
        <div className='absolute inset-0 bg-black/40 flex items-center justify-center rounded-lg'>
          <Button variant='fill' color='primary' size='small' onPress={onApply}>
            Apply
          </Button>
        </div>
      )}
    </div>
  );
};
