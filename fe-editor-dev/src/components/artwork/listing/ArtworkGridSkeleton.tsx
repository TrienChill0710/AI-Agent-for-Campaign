'use client';

import classNames from 'classnames';
import styles from '@/components/artwork/artwork.module.css';

interface ArtworkGridSkeletonProps {
  count?: number;
}

const DEFAULT_SKELETON_COUNT = 10;

function ArtworkCardSkeleton({ itemKey }: { itemKey: string }) {
  return (
    <div
      data-item-key={itemKey}
      className={classNames(styles.artworkCard, 'animate-pulse')}
      aria-hidden='true'
    >
      <div className='aspect-215/165 w-full rounded-2xl bg-(--background-neutral-medium)' />
      <div className={styles.artworkInfoRow}>
        <div className={styles.artworkTextBlock}>
          <div className='h-3.5 w-3/5 rounded-md bg-(--background-neutral-medium)' />
          <div className='mt-2 h-3 w-2/5 rounded-md bg-(--background-neutral-medium)' />
        </div>
      </div>
    </div>
  );
}

export default function ArtworkGridSkeleton({
  count = DEFAULT_SKELETON_COUNT,
}: ArtworkGridSkeletonProps) {
  return (
    <div className='artwork-grid' role='status' aria-label='Loading artworks'>
      {Array.from({ length: count }, (_, index) => (
        <ArtworkCardSkeleton key={index} itemKey={`skeleton-${index}`} />
      ))}
    </div>
  );
}
