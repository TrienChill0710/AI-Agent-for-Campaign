'use client';

import classNames from 'classnames';
import Image from 'next/image';
import { useEffect, useRef } from 'react';
import { Button as RACButton } from 'react-aria-components';
import type { SelectionItem } from '@/types/campaign.types';

interface MockupRailProps {
  items: SelectionItem[];
  activeId: string | null;
  onSelect: (id: string) => void;
}

export default function MockupRail({ items, activeId, onSelect }: MockupRailProps) {
  const railRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const rail = railRef.current;
    const item = activeId
      ? rail?.querySelector<HTMLElement>('[aria-current="true"]')?.parentElement
      : null;
    if (!rail || !item) return;
    if (item.offsetTop < rail.scrollTop) rail.scrollTop = item.offsetTop;
    else if (item.offsetTop + item.offsetHeight > rail.scrollTop + rail.clientHeight) {
      rail.scrollTop = item.offsetTop + item.offsetHeight - rail.clientHeight;
    }
  }, [activeId]);

  return (
    <ul
      ref={railRef}
      aria-label='Selected mockups'
      className='scrollbar-none absolute top-16 bottom-16 left-7 z-20 m-0 flex w-16 list-none flex-col gap-3 overflow-y-auto p-0'
    >
      {items.map((item) => {
        const isActive = item.id === activeId;
        return (
          <li key={item.id} className='shrink-0'>
            <RACButton
              aria-label={`Go to ${item.title}`}
              aria-current={isActive ? 'true' : undefined}
              className={classNames(
                'relative box-border block size-16 cursor-pointer overflow-hidden rounded-lg border-solid bg-(--background-common-surface) p-0 outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--border-primary-default)',
                isActive
                  ? 'border-2 border-(--border-primary-light-selected)'
                  : 'border border-(--border-neutral-light)',
              )}
              onPress={() => onSelect(item.id)}
            >
              {item.thumbnail ? (
                <Image
                  src={item.thumbnail}
                  alt=''
                  fill
                  unoptimized
                  sizes='64px'
                  className='object-cover'
                />
              ) : null}
            </RACButton>
          </li>
        );
      })}
    </ul>
  );
}
