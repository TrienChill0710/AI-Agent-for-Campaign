'use client';

import classNames from 'classnames';
import type { ReactNode } from 'react';
import Button from '@/components/system/Button/Button';

interface PanelEmptyStateProps {
  icon: ReactNode;
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  variant?: 'panel' | 'page';
}

export default function PanelEmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
  variant = 'panel',
}: PanelEmptyStateProps) {
  const isPage = variant === 'page';
  return (
    <div
      className={classNames(
        'flex w-full flex-col items-center gap-6 px-4',
        isPage ? 'pt-8 pb-12' : 'py-8',
      )}
    >
      <div className='flex w-full flex-col items-center gap-2'>
        {icon}
        <div className='flex w-full flex-col items-center gap-1.5 text-center'>
          <p className='text-(--content-neutral-strong) t12-medium'>{title}</p>
          {description && (
            <p className='text-(--content-neutral-medium) t12-medium'>{description}</p>
          )}
        </div>
      </div>
      {actionLabel && (
        <Button
          variant={isPage ? 'outline' : 'fill'}
          color='neutral'
          size='small'
          onPress={onAction}
        >
          {actionLabel}
        </Button>
      )}
    </div>
  );
}
