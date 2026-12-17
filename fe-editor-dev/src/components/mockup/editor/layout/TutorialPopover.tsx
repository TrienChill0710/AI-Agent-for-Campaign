'use client';

import type React from 'react';
import { CirclePlay } from 'lucide-react';
import Button from '@/components/system/Button/Button';

interface TutorialPopoverProps {
  title: string;
  description: string;
  arrowDirection?: 'left' | 'right';
  preview?: React.ReactNode;
  onViewTutorial?: () => void;
  onGotIt: () => void;
}

export default function TutorialPopover({
  title,
  description,
  arrowDirection = 'left',
  preview,
  onViewTutorial,
  onGotIt,
}: TutorialPopoverProps) {
  const arrow = (
    <div
      className='w-2 h-4 shrink-0'
      style={{
        clipPath:
          arrowDirection === 'left'
            ? 'polygon(100% 0, 0 50%, 100% 100%)'
            : 'polygon(0 0, 100% 50%, 0 100%)',
        backgroundColor: 'white',
      }}
    />
  );

  return (
    <div
      className='flex items-center'
      style={{
        filter:
          'drop-shadow(0px 1px 4px rgba(0,0,0,0.1)) drop-shadow(0px 0px 24px rgba(0,0,0,0.1))',
      }}
    >
      {arrowDirection === 'left' && arrow}

      <div className='w-(--width-tutorial-popover) bg-white rounded-2xl p-3 flex flex-col gap-6'>
        <div className='flex flex-col gap-3'>
          <p className='text-sm font-semibold text-(--content-neutral-strong)'>{title}</p>
          {preview ?? (
            <div className='w-full h-(--height-tutorial-preview) bg-(--background-neutral-light) rounded-lg flex items-center justify-center'>
              <CirclePlay size={24} className='text-(--content-neutral-medium)' strokeWidth={1.5} />
            </div>
          )}
          <p className='text-xs text-(--content-neutral-medium) leading-4'>{description}</p>
        </div>

        <div className='flex items-center justify-end gap-2'>
          {onViewTutorial && (
            <Button variant='outline' color='neutral' size='small' onPress={onViewTutorial}>
              View tutorial
            </Button>
          )}
          <Button variant='fill' color='primary' size='small' onPress={onGotIt}>
            Got it
          </Button>
        </div>
      </div>

      {arrowDirection === 'right' && arrow}
    </div>
  );
}
