'use client';

import classNames from 'classnames';
import type { HTMLAttributes, ReactNode } from 'react';

import styles from './CampaignDashedCard.module.css';

interface CampaignDashedCardProps extends HTMLAttributes<HTMLDivElement> {
  illustration: ReactNode;
  label: string;
  action: ReactNode;
  isHighlighted?: boolean;
  isDisabled?: boolean;
}

export default function CampaignDashedCard({
  illustration,
  label,
  action,
  isHighlighted = false,
  isDisabled = false,
  className,
  ...props
}: CampaignDashedCardProps) {
  return (
    <div
      {...props}
      className={classNames(
        'flex w-full self-start flex-col items-center justify-center gap-4.5 overflow-hidden rounded-2xl border-2 border-dashed aspect-square px-2 py-3 text-center transition-colors md:px-8.5 md:py-8.25',
        isHighlighted && !isDisabled
          ? 'border-(--border-primary-default) bg-(--background-primary-subtle)'
          : 'border-(--border-neutral-medium) bg-(--background-common-surface)',
        isDisabled && 'opacity-50',
        className,
      )}
    >
      <div className='flex w-full flex-col items-center gap-3'>
        <span className={classNames('flex', styles.illustration)}>{illustration}</span>
        <p className='m-0 t12-medium text-(--content-neutral-strong)'>{label}</p>
      </div>
      {action}
    </div>
  );
}
