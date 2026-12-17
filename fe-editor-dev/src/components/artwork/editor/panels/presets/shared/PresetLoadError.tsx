import type React from 'react';
import Button from '@/components/system/Button/Button';

export default function PresetLoadError({
  text,
  retryLabel = 'Try again',
  onRetry,
}: {
  text: string;
  retryLabel?: string;
  onRetry: () => void;
}): React.ReactElement {
  return (
    <div className='flex flex-1 flex-col items-center justify-center gap-3 py-10' role='alert'>
      <p className='m-0 max-w-50 text-center t12-regular text-(--content-neutral-medium)'>{text}</p>
      <Button variant='outline' color='neutral' size='small' onPress={onRetry}>
        {retryLabel}
      </Button>
    </div>
  );
}
