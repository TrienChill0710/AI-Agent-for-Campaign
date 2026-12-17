'use client';

import FontSample, { isFontUrl } from '@/components/assets/FontSample';
import CardImage from '@/components/assets/CardImage';
import type { CSSProperties, ReactNode } from 'react';
import FolderBack from '@/assets/images/library-folder-back.svg';
import FolderFlap from '@/assets/images/library-folder-flap.svg';

const RATIO = 179 / 216;

interface TileSpot {
  x: number;
  y: number;
  rotate: number;
  hoverX: number;
  hoverY: number;
  hoverRotate: number;
}

interface TileLayout {
  size: number;
  padding: string;
  radius: string;
  shadow?: string;
  spots: TileSpot[];
}

const SHADOW = '0 1px 4px rgba(0,0,0,0.1), 0 0 24px -4px rgba(0,0,0,0.1)';

const LAYOUTS: Record<number, TileLayout> = {
  1: {
    size: 38.89,
    padding: '15.97%',
    radius: '9.52%',
    spots: [{ x: 49.54, y: 44.88, rotate: -10, hoverX: 49.54, hoverY: 38.18, hoverRotate: -13 }],
  },
  2: {
    size: 37.04,
    padding: '15.97%',
    radius: '10%',
    shadow: '0 1.07px 4.26px rgba(0,0,0,0.1), 0 0 25.56px -4.26px rgba(0,0,0,0.1)',
    spots: [
      { x: 36.27, y: 54.84, rotate: -16, hoverX: 33.49, hoverY: 45.9, hoverRotate: -20 },
      { x: 63.28, y: 45.35, rotate: 4, hoverX: 65.6, hoverY: 38.65, hoverRotate: 10 },
    ],
  },
  3: {
    size: 34.78,
    padding: '10.65%',
    radius: '10.65%',
    shadow: SHADOW,
    spots: [
      { x: 26.08, y: 55.96, rotate: -18, hoverX: 24.79, hoverY: 47.16, hoverRotate: -24.11 },
      { x: 49.39, y: 45.35, rotate: 4, hoverX: 47.73, hoverY: 36.31, hoverRotate: 5.89 },
      { x: 74.68, y: 46.77, rotate: 18, hoverX: 75.47, hoverY: 39.92, hoverRotate: 29.89 },
    ],
  },
};

export const LIBRARY_FOLDER_INSET: CSSProperties = {
  left: '3%',
  top: '8.38%',
  width: '94%',
  height: '86.59%',
};

const BACK: CSSProperties = { left: '-5.11%', top: '-8.49%', width: '110.65%', height: '112.85%' };
const FLAP: CSSProperties = { left: '-1.85%', top: '58.1%', width: '103.7%', height: '44.69%' };
const FLAP_GLASS: CSSProperties = {
  left: 0,
  top: '60.34%',
  width: '100%',
  height: '40.22%',
  borderRadius: '7.93% / 25%',
  backdropFilter: 'blur(8.24px)',
  WebkitBackdropFilter: 'blur(8.24px)',
};

interface LibraryFolderProps {
  previews?: string[];
  tiles?: ReactNode[];
  fit?: 'contain' | 'cover';
  unoptimized?: boolean;
}

export default function LibraryFolder({
  previews = [],
  tiles,
  fit = 'contain',
  unoptimized,
}: LibraryFolderProps) {
  const contents: ReactNode[] = (tiles ?? previews.filter(Boolean)).slice(0, 3);
  const layout = LAYOUTS[contents.length];
  const isFramed = Boolean(tiles) || fit === 'contain';

  return (
    <div className='absolute inset-0'>
      <FolderBack className='absolute' style={BACK} />

      {layout?.spots.map((spot, index) => {
        const content = contents[index];
        const dx = ((spot.hoverX - spot.x) / layout.size) * 100;
        const dy = (((spot.hoverY - spot.y) * RATIO) / layout.size) * 100;
        return (
          <div
            key={index}
            className='absolute aspect-square translate-x-(--tx) translate-y-(--ty) transition-transform duration-200 ease-out group-hover:translate-x-(--htx) group-hover:translate-y-(--hty)'
            style={
              {
                left: `${spot.x}%`,
                top: `${spot.y}%`,
                width: `${layout.size}%`,
                '--tx': '-50%',
                '--ty': '-50%',
                '--htx': `calc(-50% + ${dx}%)`,
                '--hty': `calc(-50% + ${dy}%)`,
              } as CSSProperties
            }
          >
            <div
              className={`relative h-full w-full overflow-hidden rotate-(--r) transition-transform duration-200 ease-out group-hover:rotate-(--hr) ${
                isFramed ? 'bg-white' : ''
              }`}
              style={
                {
                  padding: isFramed && !tiles ? layout.padding : 0,
                  borderRadius: layout.radius,
                  boxShadow: isFramed ? layout.shadow : undefined,
                  '--r': `${spot.rotate}deg`,
                  '--hr': `${spot.hoverRotate}deg`,
                } as CSSProperties
              }
            >
              <div className='relative h-full w-full'>
                {typeof content !== 'string' ? (
                  content
                ) : isFontUrl(content) ? (
                  <FontSample url={content} scale={0.6} />
                ) : (
                  <CardImage
                    src={content}
                    alt=''
                    fill
                    sizes='90px'
                    unoptimized={unoptimized}
                    className={fit === 'cover' ? 'object-cover' : 'object-contain'}
                  />
                )}
              </div>
            </div>
          </div>
        );
      })}

      <div className='absolute' style={FLAP_GLASS} />
      <FolderFlap className='absolute' style={FLAP} />
    </div>
  );
}
