'use client';

import type React from 'react';
import NextImage from 'next/image';
import SkeletonBlock from '@/components/artwork/editor/panels/shared/SkeletonBlock';

const SELECTED_CLASS = 'border-2 border-(--border-neutral-medium-selected)';
const IDLE_CLASS =
  'border-1-5 border-(--border-common-card-on-surface) hover:border-(--border-neutral-medium-hover)';

export function BuyerPreviewOptionGrid({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}): React.ReactElement {
  return (
    <div className='flex flex-col gap-2'>
      <span className='t12-medium truncate text-(--content-neutral-medium)'>{label}</span>
      <div className='relative flex flex-wrap gap-3'>{children}</div>
    </div>
  );
}

export function BuyerPreviewOptionHint({ text }: { text: string }): React.ReactElement {
  return <p className='t12-medium text-(--content-neutral-light)'>{text}</p>;
}

const SKELETON_KEYS = Array.from({ length: 4 }, (_, index) => `skeleton-${index}`);

export function BuyerPreviewOptionSkeleton(): React.ReactElement {
  return (
    <>
      {SKELETON_KEYS.map((key) => (
        <SkeletonBlock key={key} className='size-14 shrink-0' />
      ))}
    </>
  );
}

export function BuyerPreviewImageOption({
  src,
  label,
  isSelected,
  onPress,
}: {
  src: string;
  label: string;
  isSelected: boolean;
  onPress: () => void;
}): React.ReactElement {
  return (
    <button
      type='button'
      aria-label={label}
      aria-pressed={isSelected}
      onClick={onPress}
      className={`size-14 shrink-0 cursor-pointer overflow-hidden rounded-lg border-solid bg-(--background-common-surface) p-2 transition-colors ${
        isSelected ? SELECTED_CLASS : IDLE_CLASS
      }`}
    >
      <span className='relative block size-full'>
        {src ? (
          <NextImage src={src} alt='' fill sizes='40px' unoptimized className='object-contain' />
        ) : null}
      </span>
    </button>
  );
}

export function BuyerPreviewColorOption({
  color,
  isSelected,
  onPress,
}: {
  color: string;
  isSelected: boolean;
  onPress: () => void;
}): React.ReactElement {
  return (
    <button
      type='button'
      aria-label={color}
      aria-pressed={isSelected}
      onClick={onPress}
      className={`size-14 shrink-0 cursor-pointer overflow-hidden rounded-lg border-solid transition-colors ${
        isSelected ? SELECTED_CLASS : IDLE_CLASS
      }`}
    >
      <span className='block size-full' style={{ backgroundColor: color }} />
    </button>
  );
}
