'use client';

import FontSample, { isFontUrl } from '@/components/assets/FontSample';
import Image from 'next/image';

const PREVIEW_TILES = [
  { left: '69.07%', top: '58.83%', size: '31.66%', rotate: 8, pad: '19.4%' },
  { left: '30.23%', top: '55.02%', size: '31.66%', rotate: -8, pad: '19.4%' },
  { left: '49.99%', top: '45.65%', size: '39.93%', rotate: 0, pad: '15.38%' },
];

const TILE_FOR_IMAGE = [2, 1, 0];

const FONT_TEXT_FOR_TILE = ['a', 'A', 'Aa'];

interface CollectionPreviewProps {
  images: string[];
  fit?: 'contain' | 'cover';
  tileRadius?: string;
}

export default function CollectionPreview({
  images,
  fit = 'contain',
  tileRadius = '8%',
}: CollectionPreviewProps) {
  const isCover = fit === 'cover';

  const previews = images
    .filter(Boolean)
    .slice(0, PREVIEW_TILES.length)
    .map((src, index) => ({ src, index: TILE_FOR_IMAGE[index] }))
    .sort((a, b) => a.index - b.index);

  return (
    <>
      {previews.map(({ src, index }) => {
        const tile = PREVIEW_TILES[index];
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
              width: tile.size,
              aspectRatio: '1 / 1',
              borderRadius: tileRadius,
              transform: `translate(-50%, -50%) rotate(${tile.rotate}deg)`,
            }}
          >
            <div className='absolute' style={{ inset: isCover ? 0 : tile.pad }}>
              {isFontUrl(src) ? (
                <FontSample url={src} text={FONT_TEXT_FOR_TILE[index]} scale={0.6} />
              ) : (
                <Image
                  src={src}
                  alt=''
                  fill
                  sizes='100px'
                  className={isCover ? 'object-cover' : 'object-contain'}
                />
              )}
            </div>
          </div>
        );
      })}
    </>
  );
}
