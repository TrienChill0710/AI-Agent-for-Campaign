'use client';

import type { DraggableAttributes, DraggableSyntheticListeners } from '@dnd-kit/core';
import classNames from 'classnames';
import Image from 'next/image';
import ChevronUpIcon from '@/assets/icons/chevron-up-16.svg';
import ReorderIcon from '@/assets/icons/campaign/reorder-12.svg';
import IconButton from '@/components/system/IconButton/IconButton';
import type { OptionPageView } from './types';

interface PageGroupReorder {
  setActivatorNodeRef: (element: HTMLElement | null) => void;
  attributes: DraggableAttributes;
  listeners: DraggableSyntheticListeners;
  isDragging: boolean;
}

interface PageGroupHeaderProps {
  page: OptionPageView;
  isExpanded: boolean;
  onToggle: () => void;
  reorder?: PageGroupReorder;
}

export default function PageGroupHeader({
  page,
  isExpanded,
  onToggle,
  reorder,
}: PageGroupHeaderProps) {
  return (
    <div className='flex w-full shrink-0 items-center gap-2 overflow-clip bg-(--background-neutral-light) px-3 py-2'>
      <IconButton
        size='24'
        aria-label={`${isExpanded ? 'Collapse' : 'Expand'} ${page.name}`}
        aria-expanded={isExpanded}
        icon={
          <ChevronUpIcon
            viewBox='0 0 16 16'
            className={classNames(
              'size-4 text-(--content-neutral-medium) transition-transform duration-150 ease-initial motion-reduce:transition-none',
              !isExpanded && 'rotate-180',
            )}
          />
        }
        onPress={onToggle}
      />
      <div className='flex min-w-0 flex-1 items-center gap-2'>
        <span className='relative size-6 shrink-0 overflow-clip rounded-sm bg-(--background-neutral-medium)'>
          {page.thumbnail && (
            <Image
              src={page.thumbnail}
              alt=''
              fill
              unoptimized
              sizes='24px'
              className='object-cover'
            />
          )}
        </span>
        <span className='min-w-0 flex-1 truncate text-(--content-neutral-strong) t12-medium'>
          {page.name}
        </span>
      </div>
      {reorder && (
        <button
          ref={reorder.setActivatorNodeRef}
          type='button'
          aria-label={`Reorder ${page.name}`}
          className={classNames(
            'flex shrink-0 touch-none items-center justify-center rounded-full p-0.5 text-(--content-neutral-medium) transition-colors hover:bg-(--background-neutral-medium)',
            reorder.isDragging ? 'cursor-grabbing bg-(--background-neutral-medium)' : 'cursor-grab',
          )}
          {...reorder.attributes}
          {...reorder.listeners}
        >
          <ReorderIcon viewBox='0 0 12 12' className='size-3' aria-hidden='true' />
        </button>
      )}
    </div>
  );
}
