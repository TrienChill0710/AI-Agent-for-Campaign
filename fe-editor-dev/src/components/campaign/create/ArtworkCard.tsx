'use client';

import classNames from 'classnames';
import Image from 'next/image';
import type { SelectionItem } from '@/types/campaign.types';
import ArtworkPagesTag from './ArtworkPagesTag';

interface ArtworkCardProps {
  item: SelectionItem;
  isSelected: boolean;
  onSelect: (item: SelectionItem) => void;
  isBusy?: boolean;
}

export default function ArtworkCard({
  item,
  isSelected,
  onSelect,
  isBusy = false,
}: ArtworkCardProps) {
  const busy = item.uploading || isBusy;
  const pages = item.pages ?? [];
  const hasPages = pages.length > 1;

  return (
    <div className='flex w-full flex-col gap-1'>
      <button
        type='button'
        className='group relative flex w-full cursor-pointer flex-col items-stretch gap-4 rounded-2xl border-none bg-transparent p-0 text-left outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--border-primary-default) disabled:cursor-default'
        disabled={busy}
        aria-pressed={isSelected}
        onClick={() => onSelect(item)}
      >
        <div className='relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-2xl border border-(--border-neutral-light) bg-(--background-neutral-light) p-4'>
          <div className='relative size-full'>
            {item.thumbnail ? (
              <Image
                src={item.thumbnail}
                alt={item.title}
                fill
                unoptimized
                sizes='(max-width: 768px) 50vw, 25vw'
                className='object-contain'
              />
            ) : null}
          </div>
          {busy ? (
            <div
              className='absolute -inset-px z-1 flex items-center justify-center bg-(--background-overlay-default)'
              role='status'
              aria-label={item.uploading ? `Uploading ${item.title}` : `Loading ${item.title}`}
            >
              <span className='size-6 animate-spin rounded-full border-2 border-(--base-neutral-white) border-t-transparent' />
            </div>
          ) : (
            <div
              className={classNames(
                'absolute -inset-px z-1 bg-(--base-overlay-black-alpha-200) opacity-0 transition-opacity duration-120 group-hover:opacity-100 group-focus-visible:opacity-100',
                isSelected && 'opacity-100',
              )}
            />
          )}
        </div>
        <p className='m-0 truncate t16-medium text-(--content-foreground)'>{item.title}</p>
      </button>
      {hasPages ? (
        <div className='flex min-w-0 items-center gap-1'>
          <p className='m-0 min-w-0 truncate t14-medium text-(--content-neutral-medium)'>
            Including {pages.length} pages
          </p>
          <ArtworkPagesTag title={item.title} pages={pages} />
        </div>
      ) : null}
    </div>
  );
}
