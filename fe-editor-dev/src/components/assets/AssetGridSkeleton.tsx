'use client';

import { type ReactNode, useState } from 'react';
import { ASPECT } from '@/components/assets/AssetCard';
import AssetGrid from '@/components/assets/AssetGrid';
import CollectionFolder from '@/components/assets/CollectionFolder';
import LibraryFolder, { LIBRARY_FOLDER_INSET } from '@/components/assets/LibraryFolder';
import ThumbnailBadge from '@/components/assets/ThumbnailBadge';
import {
  assetSwatchGridColumns,
  assetSwatchPageLimit,
  ELEMENTS_PAGE_LIMIT,
} from '@/constants/assets.constant';
import { useMiniSidebarColumns } from '@/hooks/assets/useMiniSidebarColumns';

const PULSE = 'animate-pulse bg-(--background-neutral-light)';

const LEVELS = {
  libraries: { columns: 'card', aspect: 'library', hasSubtitle: true },
  collections: { columns: 'card', aspect: 'collection', hasSubtitle: true },
  palettes: { columns: 'card', aspect: 'square', hasSubtitle: true },
  items: { columns: 'item', aspect: 'square', hasSubtitle: false },
} as const;

type GridLevel = keyof typeof LEVELS;

const LIBRARY_TILES = [0, 1, 2].map((index) => (
  <div key={index} className={`h-full w-full ${PULSE}`} />
));

function Media({ level }: { level: GridLevel }) {
  if (level === 'libraries') {
    return (
      <div className='absolute' style={LIBRARY_FOLDER_INSET}>
        <LibraryFolder tiles={LIBRARY_TILES} />
      </div>
    );
  }
  if (level === 'collections') return <CollectionFolder images={[]} isLoading />;
  const isPalette = level === 'palettes';
  return (
    <div
      className={`absolute inset-0 overflow-hidden rounded-2xl p-3 inset-ring-1 inset-ring-(--border-neutral-light) ${
        isPalette ? 'bg-(--background-common-canvas)' : 'bg-(--background-common-surface)'
      }`}
    >
      <div className={`h-full w-full rounded-xl ${PULSE}`} />
      <ThumbnailBadge
        className={`${isPalette ? 'bottom-4.5 left-4.5' : 'bottom-2 left-2'} w-10`}
        fallback={<div className={`h-full w-full ${PULSE}`} />}
      />
    </div>
  );
}

function SwatchSkeleton({ cells }: { cells: number }) {
  const [grid, setGrid] = useState<HTMLDivElement | null>(null);
  const miniColumns = useMiniSidebarColumns(grid, 'swatch');

  return (
    <div
      ref={setGrid}
      role='status'
      aria-label='Loading'
      aria-busy='true'
      className='grid gap-x-4 gap-y-2'
      style={{ gridTemplateColumns: miniColumns ?? assetSwatchGridColumns }}
    >
      {Array.from({ length: cells }, (_, index) => (
        <div key={index} className='flex w-full flex-col items-center gap-3 px-4 pt-4 pb-3'>
          <div className='relative size-28'>
            <div className={`absolute top-4 left-4 size-20 rounded-full ${PULSE}`} />
            <ThumbnailBadge
              className='bottom-0 left-0 w-10'
              fallback={<div className={`h-full w-full ${PULSE}`} />}
            />
          </div>
          <div className='flex h-6 items-center'>
            <div className={`h-3 w-20 rounded ${PULSE}`} />
          </div>
        </div>
      ))}
    </div>
  );
}

function SkeletonCell({ media, hasSubtitle }: { media: ReactNode; hasSubtitle: boolean }) {
  return (
    <div className='flex flex-col gap-3 p-3'>
      {media}
      <div className='flex h-10 flex-col justify-center gap-1.5'>
        <div className={`h-3 w-3/5 rounded ${PULSE}`} />
        {hasSubtitle && <div className={`h-3 w-2/5 rounded ${PULSE}`} />}
      </div>
    </div>
  );
}

export type MixedSkeletonKind = 'folder' | 'item';

function MixedSkeleton({ kinds }: { kinds: MixedSkeletonKind[] }) {
  return (
    <div role='status' aria-label='Loading' aria-busy='true'>
      <AssetGrid columns='card'>
        {kinds.map((kind, index) =>
          kind === 'folder' ? (
            <SkeletonCell
              key={index}
              hasSubtitle
              media={
                <div className={`relative w-full ${ASPECT.square}`}>
                  <div className={`absolute right-0 bottom-0 left-0 ${ASPECT.library}`}>
                    <div className='absolute' style={LIBRARY_FOLDER_INSET}>
                      <LibraryFolder tiles={LIBRARY_TILES} />
                    </div>
                  </div>
                </div>
              }
            />
          ) : (
            <SkeletonCell
              key={index}
              hasSubtitle={false}
              media={
                <div className={`relative w-full ${ASPECT.square}`}>
                  <Media level='items' />
                </div>
              }
            />
          ),
        )}
      </AssetGrid>
    </div>
  );
}

interface AssetGridSkeletonProps {
  level: GridLevel | 'swatches';
  count?: number;
  kinds?: MixedSkeletonKind[];
}

export default function AssetGridSkeleton({ level, count = 6, kinds }: AssetGridSkeletonProps) {
  if (kinds) {
    const cellKinds = kinds.slice(0, ELEMENTS_PAGE_LIMIT);
    return cellKinds.length ? <MixedSkeleton kinds={cellKinds} /> : null;
  }
  const cells = Math.min(count, level === 'swatches' ? assetSwatchPageLimit : ELEMENTS_PAGE_LIMIT);
  // A collection known to be empty has nothing to hold a place for.
  if (cells === 0) return null;
  if (level === 'swatches') return <SwatchSkeleton cells={cells} />;
  const shape = LEVELS[level];

  return (
    <div role='status' aria-label='Loading' aria-busy='true'>
      <AssetGrid columns={shape.columns}>
        {Array.from({ length: cells }, (_, index) => (
          <SkeletonCell
            key={index}
            hasSubtitle={shape.hasSubtitle}
            media={
              <div className={`relative w-full ${ASPECT[shape.aspect]}`}>
                <Media level={level} />
              </div>
            }
          />
        ))}
      </AssetGrid>
    </div>
  );
}
