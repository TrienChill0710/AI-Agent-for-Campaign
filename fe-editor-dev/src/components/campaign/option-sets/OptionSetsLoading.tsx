'use client';

import Image from 'next/image';
import Button from '@/components/system/Button/Button';
import styles from '../Campaign.module.css';
import OptionSkeletonCard from './preview/OptionSkeletonCard';

interface OptionSetsLoadingProps {
  artworkThumbnail: string;
  onCancel: () => void;
}

const SKELETON_CARDS = Array.from({ length: 6 }, (_, index) => index);

export default function OptionSetsLoading({ artworkThumbnail, onCancel }: OptionSetsLoadingProps) {
  return (
    <div className='flex min-h-0 flex-1 items-center justify-center p-4'>
      <div className='relative flex h-full w-full max-w-4xl items-start gap-4 overflow-hidden rounded-xl border border-(--border-neutral-light) bg-(--background-common-inverse) p-4'>
        <div className='relative aspect-square min-w-0 flex-1 max-w-89.5 overflow-hidden rounded-(--radius-14) border border-(--border-neutral-light) bg-(--background-common-inverse)'>
          {artworkThumbnail && (
            <Image
              src={artworkThumbnail}
              alt='Your artwork'
              fill
              unoptimized
              sizes='358px'
              className='object-contain'
            />
          )}
          <div className={`absolute inset-0 ${styles.loadingShimmer}`} aria-hidden='true' />
        </div>
        <div className='flex min-w-0 flex-1 flex-col gap-6'>
          {SKELETON_CARDS.map((index) => {
            const barClass =
              index === SKELETON_CARDS.length - 1
                ? 'bg-(--background-neutral-medium)'
                : 'bg-(--background-neutral-light)';
            return <OptionSkeletonCard key={index} barClass={barClass} />;
          })}
        </div>
        <div
          className={`absolute inset-x-0 bottom-0 flex flex-col items-center gap-4 px-4 py-11 ${styles.loadingFade}`}
        >
          <p className='text-center text-(--content-neutral-medium) t16-semibold'>
            Building your option set based on your artwork...
          </p>
          <Button variant='outline' color='neutral' size='small' onPress={onCancel}>
            Cancel
          </Button>
        </div>
      </div>
    </div>
  );
}
