'use client';

import classNames from 'classnames';
import Image from 'next/image';
import { Button as RACButton } from 'react-aria-components';
import type { StepCardData } from '@/types/campaign.types';
import styles from '../Campaign.module.css';

const stepCardThumbImageClass =
  'absolute inset-0 h-8 w-8 rounded-md border-sm border-(--border-neutral-light) object-cover';

interface CampaignStepCardProps {
  card: StepCardData;
  onEdit?: () => void;
}

export default function CampaignStepCard({ card, onEdit }: CampaignStepCardProps) {
  const [front, back] = card.thumbnails;

  return (
    <div className='flex w-full flex-col justify-center rounded-lg border border-(--border-neutral-light) bg-(--background-common-inverse) p-3'>
      <div className='flex items-center gap-2'>
        <div className='relative h-8 w-8 shrink-0'>
          {front && (
            <Image
              width={32}
              height={32}
              unoptimized
              className={stepCardThumbImageClass}
              src={front}
              alt=''
            />
          )}
          {back && (
            <Image
              width={32}
              height={32}
              unoptimized
              className={classNames(
                stepCardThumbImageClass,
                styles.stepCardThumbBack,
                'rotate-(--rotate-10)',
              )}
              src={back}
              alt=''
            />
          )}
        </div>
        <span className='flex min-w-0 flex-1 items-center gap-1 t12-medium text-(--content-neutral-strong)'>
          <span className='min-w-0 truncate'>{card.name}</span>
          {card.moreCount ? <span className='shrink-0'>+{card.moreCount}</span> : null}
        </span>
        {onEdit && (
          <RACButton
            className='cursor-pointer rounded-xl border-none bg-transparent p-0 t12-medium text-(--content-primary-default)'
            onPress={onEdit}
          >
            Edit
          </RACButton>
        )}
      </div>
    </div>
  );
}
