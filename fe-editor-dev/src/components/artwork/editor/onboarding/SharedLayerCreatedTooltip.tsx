'use client';

import type React from 'react';
import Button from '@/components/system/Button/Button';

type SharedLayerCreatedTooltipProps = {
  onDismiss: () => void;
};

export default function SharedLayerCreatedTooltip({
  onDismiss,
}: SharedLayerCreatedTooltipProps): React.ReactElement {
  return (
    <div
      role='dialog'
      aria-label='Shared layer'
      data-panel
      className='flex items-start'
      style={{
        filter:
          'drop-shadow(0px 1px 2px rgba(0,0,0,0.1)) drop-shadow(0px 0px 12px rgba(0,0,0,0.1))',
      }}
    >
      <svg
        className='mt-20 h-4 w-2 shrink-0 text-(--background-common-surface)'
        viewBox='0 0 8 16'
        aria-hidden='true'
      >
        <path
          d='M8 0V16L1.41421 9.41421C0.633165 8.63317 0.633165 7.36684 1.41421 6.58579L8 0Z'
          fill='currentColor'
        />
      </svg>
      <div className='flex w-78 flex-col gap-6 rounded-2xl bg-(--background-common-surface) p-3'>
        <div className='flex flex-col gap-3'>
          <p className='m-0 t14-semibold text-(--content-neutral-strong)'>Shared layer</p>
          <p className='m-0 t12-regular text-(--content-neutral-medium)'>
            Shared layers are highlighted in green, making them easy to identify across layouts.
          </p>
        </div>
        <div className='flex items-center justify-end gap-2'>
          <Button variant='fill' color='primary' size='small' onPress={onDismiss}>
            Got It
          </Button>
        </div>
      </div>
    </div>
  );
}
