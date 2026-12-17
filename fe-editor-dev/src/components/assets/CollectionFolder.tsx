'use client';

import FontSample, { isFontUrl } from '@/components/assets/FontSample';
import CardImage from '@/components/assets/CardImage';
import type { CSSProperties } from 'react';
import ThumbnailBadge from '@/components/assets/ThumbnailBadge';

interface TileSpot {
  x: string;
  y: string;
  rotate: number;
  lift: [number, number];
  hoverRotate: number;
}

const TILE_SPOTS: Record<number, { size: string; shadow: string; spots: TileSpot[] }> = {
  1: {
    size: '88px',
    shadow: '0 0.8px 3.2px rgba(0,0,0,0.1), 0 0 19.2px -3.2px rgba(0,0,0,0.1)',
    spots: [{ x: '50.09%', y: '29.66%', rotate: -8, lift: [0, -15], hoverRotate: -8 }],
  },
  2: {
    size: '78px',
    shadow: '0 0.71px 2.84px rgba(0,0,0,0.1), 0 0 17.02px -2.84px rgba(0,0,0,0.1)',
    spots: [
      { x: '31.23%', y: '27.27%', rotate: -11, lift: [-1, -17], hoverRotate: -14 },
      { x: '68.16%', y: '37.02%', rotate: 16, lift: [1, -17], hoverRotate: 16 },
    ],
  },
};

const FOLDER: CSSProperties = { top: '4.458%', width: '100%', aspectRatio: '200.5 / 163.41' };
const BACK: CSSProperties = { left: '5.129%', top: '11.355%', width: '89.494%', height: '61.609%' };
const FRONT: CSSProperties = {
  left: '-8.316%',
  top: '28.787%',
  width: '116.52%',
  height: '83.33%',
};

const FRONT_PATH =
  'M104.847 20.2689C107.97 20.269 110.96 21.5334 113.136 23.7741L120.477 31.3338C122.559 33.4777 125.421 34.6875 128.409 34.6875H200.174C206.967 34.6876 212.296 40.52 211.683 47.2862L206.406 105.581C205.867 111.535 200.875 116.095 194.896 116.095H37.5769C31.5479 116.095 26.5318 111.46 26.0565 105.45L20.306 32.7365C19.7745 26.0158 25.0848 20.2689 31.8265 20.2689H104.847Z';

const FRONT_MASK = `url("data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 232 137' preserveAspectRatio='none'><path d='${FRONT_PATH}'/></svg>`,
)}") 0 0 / 100% 100% no-repeat`;
const GLASS: CSSProperties = {
  ...FRONT,
  backdropFilter: 'blur(8.24px)',
  WebkitBackdropFilter: 'blur(8.24px)',
  mask: FRONT_MASK,
  WebkitMask: FRONT_MASK,
};

function Picture({ src, fit, sizes }: { src: string; fit: 'contain' | 'cover'; sizes: string }) {
  if (isFontUrl(src)) return <FontSample url={src} scale={0.5} />;
  return (
    <CardImage
      src={src}
      alt=''
      fill
      sizes={sizes}
      className={fit === 'cover' ? 'object-cover' : 'object-contain'}
    />
  );
}

interface CollectionFolderProps {
  images: string[];
  thumbnail?: string;
  thumbnailIndex?: number;
  fit?: 'contain' | 'cover';
  onEditThumbnail?: () => void;
  isLoading?: boolean;
}

export default function CollectionFolder({
  images,
  thumbnail,
  thumbnailIndex = 0,
  fit = 'contain',
  onEditThumbnail,
  isLoading = false,
}: CollectionFolderProps) {
  const others = images.filter((src, index) => src && index !== thumbnailIndex);
  const shown = (others.length > 0 ? others : images.filter(Boolean)).slice(0, 2);
  const layout = TILE_SPOTS[isLoading ? 2 : shown.length];

  return (
    <div className='absolute left-0' style={FOLDER}>
      <svg
        viewBox='0 0 181 102'
        preserveAspectRatio='none'
        aria-hidden
        className='absolute'
        style={BACK}
      >
        <path
          d='M168.666 0.501537C175.201 0.501694 180.498 5.79909 180.498 12.3337V89.2246C180.498 95.7592 175.201 101.057 168.666 101.057H12.3337C5.79899 101.057 0.501533 95.7593 0.501537 89.2246V12.3337C0.501541 5.799 5.799 0.501541 12.3337 0.501537H168.666Z'
          fill='#F0F0F0'
          stroke='white'
        />
      </svg>

      {layout?.spots.map((spot, index) => (
        <div
          key={index}
          className='absolute aspect-square translate-x-(--tx) translate-y-(--ty) transition-transform duration-200 ease-out group-hover:translate-x-(--htx) group-hover:translate-y-(--hty)'
          style={
            {
              left: spot.x,
              top: spot.y,
              width: layout.size,
              '--tx': '-50%',
              '--ty': '-50%',
              '--htx': `calc(-50% + ${spot.lift[0]}px)`,
              '--hty': `calc(-50% + ${spot.lift[1]}px)`,
            } as CSSProperties
          }
        >
          <div
            className='h-full w-full overflow-hidden rotate-(--r) bg-white transition-transform duration-200 ease-out group-hover:rotate-(--hr)'
            style={
              {
                padding: fit === 'cover' ? 0 : '6.25%',
                borderRadius: '12.5%',
                boxShadow: layout.shadow,
                '--r': `${spot.rotate}deg`,
                '--hr': `${spot.hoverRotate}deg`,
              } as CSSProperties
            }
          >
            <div className='relative h-full w-full'>
              {isLoading ? (
                <div className='h-full w-full animate-pulse rounded-lg bg-(--background-neutral-light)' />
              ) : (
                <Picture src={shown[index]} fit={fit} sizes='80px' />
              )}
            </div>
          </div>
        </div>
      ))}

      <div className='absolute' style={GLASS} />

      <svg
        viewBox='0 0 232 137'
        preserveAspectRatio='none'
        aria-hidden
        className='absolute overflow-visible'
        style={FRONT}
      >
        <defs>
          <filter
            id='collection-folder-front'
            x='0'
            y='0'
            width='232'
            height='136.364'
            filterUnits='userSpaceOnUse'
            colorInterpolationFilters='sRGB'
          >
            <feFlood floodOpacity='0' result='BackgroundImageFix' />
            <feColorMatrix
              in='SourceAlpha'
              values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0'
              result='hardAlpha'
            />
            <feOffset dy='1' />
            <feGaussianBlur stdDeviation='2' />
            <feComposite in2='hardAlpha' operator='out' />
            <feColorMatrix values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0.1 0' />
            <feBlend in2='BackgroundImageFix' result='near' />
            <feColorMatrix
              in='SourceAlpha'
              values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0'
              result='hardAlpha'
            />
            <feMorphology radius='4' operator='erode' in='SourceAlpha' result='far' />
            <feOffset />
            <feGaussianBlur stdDeviation='12' />
            <feComposite in2='hardAlpha' operator='out' />
            <feColorMatrix values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0.1 0' />
            <feBlend in2='near' result='shadows' />
            <feBlend in='SourceGraphic' in2='shadows' />
          </filter>
        </defs>
        <g filter='url(#collection-folder-front)'>
          <path d={FRONT_PATH} fill='#F0F0F0' fillOpacity='0.2' stroke='white' strokeWidth='0.5' />
        </g>
      </svg>

      <ThumbnailBadge
        src={thumbnail}
        className='w-10'
        style={{ top: '69.76%', left: '9.98%' }}
        fallback={
          isLoading ? (
            <div className='h-full w-full animate-pulse bg-(--background-neutral-light)' />
          ) : undefined
        }
        onEdit={onEditThumbnail}
        editLabel='Edit collection thumbnail'
      />
    </div>
  );
}
