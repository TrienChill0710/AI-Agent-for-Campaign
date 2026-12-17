'use client';

import { Eye } from 'lucide-react';
import NextImage from 'next/image';
import type React from 'react';
import { useRef } from 'react';
import Checkbox from '@/components/system/Checkbox/Checkbox';
import type { MoonStyle } from '../../data/styles';
import styles from './MoonStyleCard.module.css';

const INCOMPLETE_HINT = 'Upload all 8 phases to use this style';

export default function MoonStyleCard({
  style,
  isSelected,
  isOpen,
  onToggle,
  onOpen,
}: {
  style: MoonStyle;
  isSelected: boolean;
  isOpen: boolean;
  onToggle: () => void;
  onOpen: (card: HTMLElement) => void;
}): React.ReactElement {
  const cardRef = useRef<HTMLDivElement>(null);
  const isDisabled = !style.complete;
  return (
    <div
      ref={cardRef}
      title={isDisabled ? INCOMPLETE_HINT : undefined}
      className={`flex h-16 items-center gap-3 rounded-xl border p-3 transition-colors ${
        isSelected
          ? 'border-(--border-primary-light-selected) bg-(--background-common-surface)'
          : isOpen
            ? 'border-transparent bg-(--background-neutral-light)'
            : 'border-(--border-neutral-light) bg-(--background-common-surface) hover:border-transparent hover:bg-(--background-neutral-light)'
      }`}
    >
      <Checkbox
        size='large'
        aria-label={style.name}
        isSelected={isSelected}
        isDisabled={isDisabled}
        onChange={onToggle}
        className={`${styles.checkbox} flex min-w-0 flex-1 cursor-pointer items-center gap-3`}
        boxClassName={styles.box}
        contentClassName='flex min-w-0 flex-1 items-center gap-3'
      >
        <span className='relative size-10 shrink-0'>
          {style.thumbnail ? (
            <NextImage
              src={style.thumbnail}
              alt=''
              fill
              sizes='40px'
              unoptimized
              className='object-contain'
            />
          ) : null}
        </span>
        <span className='t12-semibold min-w-0 flex-1 truncate text-(--content-neutral-strong)'>
          {style.name}
        </span>
      </Checkbox>
      <button
        type='button'
        aria-label={`View ${style.name} phases`}
        onClick={() => cardRef.current && onOpen(cardRef.current)}
        className='flex size-6 shrink-0 cursor-pointer items-center justify-center rounded p-1 text-(--content-neutral-medium) transition-colors hover:bg-(--background-neutral-subtle)'
      >
        <Eye size={16} />
      </button>
    </div>
  );
}
