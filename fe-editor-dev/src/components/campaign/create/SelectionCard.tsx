'use client';

import Image from 'next/image';
import Checkbox from '@/components/system/Checkbox/Checkbox';
import type { SelectionItem } from '@/types/campaign.types';
import styles from './SelectionCard.module.css';

interface SelectionCardProps {
  item: SelectionItem;
  isSelected: boolean;
  onToggle: (item: SelectionItem) => void;
}

export default function SelectionCard({ item, isSelected, onToggle }: SelectionCardProps) {
  const busy = item.uploading;

  return (
    <Checkbox
      size='large'
      aria-label={item.title}
      className={styles.card}
      contentClassName={styles.content}
      boxClassName={styles.box}
      isSelected={isSelected}
      isDisabled={busy}
      onChange={() => onToggle(item)}
      onKeyDown={(event) => {
        if (event.key !== 'Enter') return;
        event.preventDefault();
        onToggle(item);
      }}
    >
      <span className='relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-2xl border border-(--border-neutral-light) bg-(--background-neutral-light)'>
        {item.thumbnail ? (
          <Image
            src={item.thumbnail}
            alt=''
            fill
            unoptimized
            sizes='(max-width: 768px) 50vw, 25vw'
            className='h-full w-full object-cover'
          />
        ) : null}
        {busy ? (
          <span
            className='absolute -inset-px z-1 flex items-center justify-center bg-(--background-overlay-default)'
            role='status'
            aria-label={`Uploading ${item.title}`}
          >
            <span className='size-6 animate-spin rounded-full border-2 border-(--base-neutral-white) border-t-transparent' />
          </span>
        ) : (
          <span
            aria-hidden='true'
            className={`${styles.overlay} absolute -inset-px z-1 bg-(--base-overlay-black-alpha-200)`}
          />
        )}
      </span>
      <span className='block truncate t16-medium text-(--content-neutral-strong)'>
        {item.title}
      </span>
    </Checkbox>
  );
}
