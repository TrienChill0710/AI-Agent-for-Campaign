'use client';

import FontSample, { isFontUrl } from '@/components/assets/FontSample';
import Image from 'next/image';
import type { CSSProperties, ReactNode } from 'react';
import FolderBack from '@/assets/images/folder-back.svg';
import FolderFlap from '@/assets/images/folder-flap.svg';

const PREVIEW_TILES = [
  { left: '29.81%', top: '57.55%', rotate: -18 },
  { left: '49.3%', top: '47.99%', rotate: 4 },
  { left: '71.15%', top: '49.27%', rotate: 18 },
];

const TILE_WIDTH = '34.78%';
const TILE_RADIUS = '6.8%';

const TILE_PADDING = '16%';

const FLAP_TOP = 59.6;

const FLAP_GLASS: CSSProperties = {
  left: '3%',
  top: `${FLAP_TOP}%`,
  width: '93.8%',
  aspectRatio: '211 / 80',
  borderRadius: '9.5% / 27.5%',
  backdropFilter: 'blur(8.24px)',
  WebkitBackdropFilter: 'blur(8.24px)',
};

const SLOTS_FOR_COUNT: Record<number, number[]> = {
  1: [1],
  2: [0, 2],
  3: [0, 1, 2],
};

interface TileSpot {
  left: string;
  top: string;
  rotate: number;
}

interface FolderLayout {
  tileWidth: string;
  /** Tiles by how many previews there are. */
  spots: Record<number, TileSpot[]>;
}

const DEFAULT_LAYOUT: FolderLayout = {
  tileWidth: TILE_WIDTH,
  spots: Object.fromEntries(
    Object.entries(SLOTS_FOR_COUNT).map(([count, slots]) => [
      count,
      slots.map((slot) => PREVIEW_TILES[slot]),
    ]),
  ),
};

interface FolderArtworkProps {
  previews: string[];
  /** The search row asks for a fixed 5px; a card scales its own with the tile. */
  tileRadius?: string;
  unoptimized?: boolean;
  tiles?: ReactNode[];
  fit?: 'contain' | 'cover';
  layout?: FolderLayout;
}

export default function FolderArtwork({
  previews,
  unoptimized,
  tiles,
  fit = 'contain',
  tileRadius = TILE_RADIUS,
  layout = DEFAULT_LAYOUT,
}: FolderArtworkProps) {
  const isCover = fit === 'cover';
  const contents: ReactNode[] = tiles ?? previews.filter(Boolean);
  const shown = contents.slice(0, PREVIEW_TILES.length);
  const spots = layout.spots[shown.length] ?? [];

  return (
    <div className='absolute' style={{ left: '-5.04%', top: '-8.47%', width: '110.08%' }}>
      <FolderBack className='block h-auto w-full' />

      <div className='absolute inset-0'>
        {shown.map((content, index) => {
          const tile = spots[index];
          return (
            <div
              key={tile.left}
              className={`absolute overflow-hidden ${
                isCover
                  ? ''
                  : 'bg-(--background-common-surface) shadow-(--effect-elevation-bottom-100)'
              }`}
              style={{
                left: tile.left,
                top: tile.top,
                width: layout.tileWidth,
                borderRadius: tileRadius,
                aspectRatio: '1 / 1',
                transform: `translate(-50%, -50%) rotate(${tile.rotate}deg)`,
              }}
            >
              <div
                className='absolute'
                style={{ inset: !isCover && typeof content === 'string' ? TILE_PADDING : 0 }}
              >
                {typeof content === 'string' && isFontUrl(content) ? (
                  <FontSample url={content} scale={0.6} />
                ) : typeof content === 'string' ? (
                  <Image
                    src={content}
                    alt=''
                    fill
                    sizes='120px'
                    unoptimized={unoptimized}
                    className={isCover ? 'object-cover' : 'object-contain'}
                  />
                ) : (
                  content
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className='absolute' style={FLAP_GLASS} />

      <FolderFlap
        className='absolute'
        style={{ left: '3.0%', top: `${FLAP_TOP}%`, width: '93.8%' }}
      />
    </div>
  );
}
