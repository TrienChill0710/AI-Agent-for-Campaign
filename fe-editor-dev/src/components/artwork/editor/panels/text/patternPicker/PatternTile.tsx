'use client';

import { Trash2 } from 'lucide-react';
import Image from 'next/image';
import type React from 'react';
import { useMemo } from 'react';
import Tooltip from '@/components/system/Tooltip/Tooltip';
import { PATTERN_OPTIONS } from '@/constants/artwork.constants';
import {
  type PatternTileStyle,
  TEXT_PATTERN_INK,
} from '@makeit-pod/core/artwork/engines/pattern/tiles';
import { paintPatternTile } from '@/lib/artwork/patternTile';
import type { PatternChoice } from '@/lib/artwork/patternChoice';

const PRESET_THUMBNAIL_INK = { ...TEXT_PATTERN_INK, base: { r: 63, g: 63, b: 70, a: 1 } };

export function patternChoiceLabel(choice: PatternChoice): string {
  if (choice.style === 'custom') return choice.imageName;
  return PATTERN_OPTIONS.find((option) => option.value === choice.style)?.label ?? choice.style;
}

function usePresetThumbnail(style: PatternTileStyle | null): string | null {
  return useMemo(() => {
    if (!style || typeof document === 'undefined') return null;
    try {
      return paintPatternTile(style, PRESET_THUMBNAIL_INK).toDataURL();
    } catch {
      return null;
    }
  }, [style]);
}

export function PatternThumbnail({
  choice,
  sizes,
}: {
  choice: PatternChoice;
  sizes: string;
}): React.ReactElement {
  const preset = usePresetThumbnail(choice.style === 'custom' ? null : choice.style);
  if (choice.style === 'custom') {
    return (
      <Image
        src={choice.imageSrc}
        alt=''
        fill
        sizes={sizes}
        draggable={false}
        className='object-cover'
      />
    );
  }
  return (
    <span
      className='absolute inset-0 bg-(--background-neutral-light) bg-cover bg-center'
      style={preset ? { backgroundImage: `url(${preset})` } : undefined}
    />
  );
}

export function PatternTile({
  choice,
  selected,
  large = false,
  onSelect,
  onDelete,
}: {
  choice: PatternChoice;
  selected: boolean;
  large?: boolean;
  onSelect: (choice: PatternChoice) => void;
  onDelete?: () => void;
}): React.ReactElement {
  const label = patternChoiceLabel(choice);
  return (
    <div className='group relative aspect-square'>
      <Tooltip content={label} placement='top' offset={8}>
        <button
          type='button'
          aria-label={label}
          aria-pressed={selected}
          onClick={() => onSelect(choice)}
          className={`relative block size-full cursor-pointer overflow-hidden rounded-xl border outline-none transition-[border-color,box-shadow] ${
            selected
              ? 'border-(--border-primary-light-selected) ring-1 ring-(--border-primary-light-selected)'
              : 'border-(--border-neutral-light) hover:border-(--border-primary-light-hover)'
          }`}
        >
          <PatternThumbnail choice={choice} sizes={large ? '108px' : '68px'} />
        </button>
      </Tooltip>
      {onDelete ? (
        <button
          type='button'
          aria-label={`Delete ${label}`}
          onClick={onDelete}
          className='absolute top-1 right-1 flex size-6 cursor-pointer items-center justify-center rounded-md bg-(--background-common-surface) text-(--content-neutral-medium) opacity-0 shadow-sm outline-none transition-opacity hover:text-(--content-neutral-strong) focus-visible:opacity-100 group-hover:opacity-100'
        >
          <Trash2 size={14} />
        </button>
      ) : null}
    </div>
  );
}

export function PatternTileGrid({
  large = false,
  className = '',
  children,
}: {
  large?: boolean;
  className?: string;
  children: React.ReactNode;
}): React.ReactElement {
  return (
    <div className={`grid gap-3 ${large ? 'grid-cols-2' : 'grid-cols-3'} ${className}`}>
      {children}
    </div>
  );
}
