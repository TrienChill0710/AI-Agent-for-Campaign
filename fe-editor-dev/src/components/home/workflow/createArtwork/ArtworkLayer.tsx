'use client';

import Image from 'next/image';
import { HOME_IMAGE } from '@/constants/home.constant';
import { layerStyle } from '@/utils/homeWorkflow.util';

export function ArtworkLayer({
  name,
  alt,
  x,
  y,
  w,
  h,
}: {
  name: string;
  alt: string;
  x: number;
  y: number;
  w: number;
  h: number;
}) {
  return (
    <Image
      src={HOME_IMAGE.artworkLayer(name)}
      alt={alt}
      width={Math.round(w)}
      height={Math.round(h)}
      className='absolute h-full w-full'
      style={layerStyle(x, y, w, h)}
      unoptimized
      priority
    />
  );
}
