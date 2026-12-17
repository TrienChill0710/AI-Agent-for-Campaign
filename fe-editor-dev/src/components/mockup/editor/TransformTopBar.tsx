'use client';

import Button from '@/components/system/Button/Button';

interface TransformTopBarProps {
  title: string;
  onDone: () => void;
  onReset?: () => void;
  isResetDisabled?: boolean;
}

export default function TransformTopBar({
  title,
  onDone,
  onReset,
  isResetDisabled = false,
}: TransformTopBarProps) {
  return (
    <div className='flex items-center justify-between p-4 shrink-0'>
      <span
        className='text-2xl font-semibold text-(--content-neutral-strong)'
        style={{ letterSpacing: '-1px' }}
      >
        {title}
      </span>
      <div className='flex items-center gap-3'>
        {onReset && (
          <Button
            variant='outline'
            color='neutral'
            size='medium'
            onPress={onReset}
            isDisabled={isResetDisabled}
          >
            Reset
          </Button>
        )}
        <Button variant='fill' color='primary' size='medium' onPress={onDone}>
          Done
        </Button>
      </div>
    </div>
  );
}
