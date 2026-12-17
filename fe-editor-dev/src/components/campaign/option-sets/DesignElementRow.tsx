'use client';

import Image from 'next/image';
import { Plus } from 'lucide-react';
import { Button as RACButton } from 'react-aria-components';
import { OPTION_TYPE_LABELS } from '@/constants/campaign.constants';
import type { DesignElement } from '@/types/campaign.types';

const thumbnailClass =
  'size-14.5 shrink-0 rounded-lg border border-(--border-neutral-light) bg-(--background-common-inverse) object-cover';

interface DesignElementRowProps {
  element: DesignElement;
  onAdd: () => void;
}

export default function DesignElementRow({ element, onAdd }: DesignElementRowProps) {
  return (
    <RACButton
      className='group flex w-full shrink-0 cursor-pointer items-center justify-between gap-3 rounded-xl py-2 pr-4 pl-2 text-left hover:bg-(--background-neutral-light)'
      onPress={onAdd}
    >
      <span className='flex min-w-0 flex-1 items-center gap-3'>
        {element.thumbnail ? (
          <Image
            width={58}
            height={58}
            unoptimized
            src={element.thumbnail}
            alt=''
            className={thumbnailClass}
          />
        ) : (
          <span className={thumbnailClass} />
        )}
        <span className='flex min-w-0 flex-1 flex-col gap-1'>
          <span className='w-full truncate text-left font-medium text-(--content-neutral-medium) t-legacy-10'>
            {OPTION_TYPE_LABELS[element.type]}
          </span>
          <span className='w-full truncate text-left text-(--content-neutral-strong) t12-medium'>
            {element.name}
          </span>
        </span>
      </span>
      <span
        className='invisible flex size-6 shrink-0 items-center justify-center rounded-full bg-(--background-primary-default) text-(--content-others-inverse) group-hover:visible'
        aria-hidden='true'
      >
        <Plus size={16} />
      </span>
    </RACButton>
  );
}
