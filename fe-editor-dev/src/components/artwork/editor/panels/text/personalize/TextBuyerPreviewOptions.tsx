'use client';

import type React from 'react';
import NextImage from 'next/image';
import { BUYER_PREVIEW_SCROLL_MAX_HEIGHT } from '@/constants/artworkPersonalize.constants';
import SkeletonBlock from '@/components/artwork/editor/panels/shared/SkeletonBlock';

const SELECTED_CLASS = 'border-2 border-(--border-neutral-medium-selected)';
const IDLE_CLASS =
  'border-1-5 border-(--border-common-card-on-surface) hover:border-(--border-neutral-medium-hover)';
const OPTION_CLASS =
  'size-16 shrink-0 cursor-pointer overflow-hidden rounded-lg border-solid transition-colors';

/** The text preview's options are 64px tiles four to a row, wider than the media preview's. */
export function TextPreviewOptions({
  children,
}: {
  children: React.ReactNode;
}): React.ReactElement {
  return (
    <div
      data-buyer-preview-scroll
      className='-mr-4 flex w-77 shrink-0 flex-col gap-6 overflow-y-auto pr-4'
      style={{ maxHeight: BUYER_PREVIEW_SCROLL_MAX_HEIGHT }}
    >
      {children}
    </div>
  );
}

const SKELETON_KEYS = Array.from({ length: 4 }, (_, index) => `skeleton-${index}`);

export function TextPreviewSkeleton(): React.ReactElement {
  return (
    <>
      {SKELETON_KEYS.map((key) => (
        <SkeletonBlock key={key} className='size-16 shrink-0' />
      ))}
    </>
  );
}

export function TextPreviewColorOption({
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
      className={`${OPTION_CLASS} ${isSelected ? SELECTED_CLASS : IDLE_CLASS}`}
    >
      <span className='block size-full' style={{ backgroundColor: color }} />
    </button>
  );
}

export function TextPreviewPatternOption({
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
      className={`${OPTION_CLASS} bg-(--background-common-surface) p-2 ${
        isSelected ? SELECTED_CLASS : IDLE_CLASS
      }`}
    >
      <span className='relative block size-full'>
        <NextImage src={src} alt='' fill sizes='48px' unoptimized className='object-contain' />
      </span>
    </button>
  );
}
