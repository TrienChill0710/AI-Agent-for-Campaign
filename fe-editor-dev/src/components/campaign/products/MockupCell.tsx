'use client';

import Image from 'next/image';
import { FileImage, Plus, Trash } from 'lucide-react';
import { useState } from 'react';
import { Button as RACButton } from 'react-aria-components';
import Tooltip from '@/components/system/Tooltip/Tooltip';
import type { SelectionItem } from '@/types/campaign.types';
import { thumb48Class } from '../campaignStyles';
import MockupMenu from './MockupMenu';
import { variantIconButtonClass, variantMockupColClass, variantNameClass } from './variantStyles';

interface MockupCellProps {
  mockups: SelectionItem[];
  mockupIds: string[];
  hoverable?: boolean;
  onPick: (mockupId: string) => void;
  onRemove: () => void;
}

export default function MockupCell({
  mockups,
  mockupIds,
  hoverable = true,
  onPick,
  onRemove,
}: MockupCellProps) {
  const [isReplaceOpen, setIsReplaceOpen] = useState(false);
  const linked = mockups.filter((mockup) => mockupIds.includes(mockup.id));

  if (linked.length === 0) {
    return (
      <div className={variantMockupColClass}>
        <MockupMenu
          mockups={mockups}
          onPick={onPick}
          placement='bottom start'
          trigger={
            <RACButton
              className='relative flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-md border border-(--border-neutral-light) bg-(--background-common-inverse) text-(--content-neutral-strong) hover:border-(--border-primary-default) hover:bg-(--background-primary-subtle) hover:text-(--content-primary-default)'
              aria-label='Link mockup'
            >
              <Plus size={24} aria-hidden='true' />
            </RACButton>
          }
        />
        <div className='flex min-w-0 flex-col gap-2'>
          <span className={`${variantNameClass} group-hover:text-(--content-primary-default)`}>
            Link mockup
          </span>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className={variantMockupColClass}>
        {linked.length === 1 ? (
          <Image
            width={48}
            height={48}
            unoptimized
            className={thumb48Class}
            src={linked[0].thumbnail ?? ''}
            alt=''
          />
        ) : (
          <div className='relative h-12 w-12 shrink-0'>
            <Image
              width={48}
              height={48}
              unoptimized
              className={`${thumb48Class} absolute inset-0 rotate-(--rotate-10)`}
              src={linked[1].thumbnail ?? ''}
              alt=''
            />
            <Image
              width={48}
              height={48}
              unoptimized
              className={`${thumb48Class} absolute inset-0`}
              src={linked[0].thumbnail ?? ''}
              alt=''
            />
          </div>
        )}
        <div className='flex min-w-0 flex-col gap-1'>
          <span
            className={`${variantNameClass} ${
              hoverable ? 'group-hover:text-(--content-primary-default)' : ''
            }`}
          >
            {linked.length === 1 ? linked[0].title : `${linked.length} mockups`}
          </span>
        </div>
      </div>
      {hoverable && (
        <div
          className={`flex items-center transition-[opacity,visibility] duration-150 group-hover:visible group-hover:opacity-100 gap-3 ${
            isReplaceOpen ? 'visible opacity-100' : 'invisible opacity-0'
          }`}
        >
          <MockupMenu
            mockups={mockups}
            onPick={onPick}
            onOpenChange={setIsReplaceOpen}
            trigger={
              <Tooltip content='Replace' offset={6}>
                <RACButton className={variantIconButtonClass} aria-label='Replace mockup'>
                  <FileImage size={20} aria-hidden='true' />
                </RACButton>
              </Tooltip>
            }
          />
          <Tooltip content='Remove' offset={6}>
            <RACButton
              className={variantIconButtonClass}
              aria-label='Remove mockup'
              onPress={onRemove}
            >
              <Trash size={20} aria-hidden='true' />
            </RACButton>
          </Tooltip>
        </div>
      )}
    </>
  );
}
