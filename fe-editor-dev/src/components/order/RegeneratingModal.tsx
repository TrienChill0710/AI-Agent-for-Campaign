'use client';

import { useEffect, useState } from 'react';
import Button from '@/components/system/Button/Button';

interface RegeneratingModalProps {
  orderCount: number;
  onCancel: () => void;
}

/**
 * The backend reports no progress, only a final response, so the bar creeps
 * towards CREEP_CEILING and is never completed here — the caller swaps this
 * modal out once the request settles. It reads as work in progress without
 * claiming a percentage the server never sent.
 */
const CREEP_CEILING = 90;
const CREEP_INTERVAL_MS = 120;

export default function RegeneratingModal({ orderCount, onCancel }: RegeneratingModalProps) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setProgress((prev) => (prev >= CREEP_CEILING ? prev : prev + (CREEP_CEILING - prev) * 0.08));
    }, CREEP_INTERVAL_MS);

    return () => clearInterval(timer);
  }, []);

  return (
    <div className='flex flex-col gap-4'>
      <div>
        <h3 className='text-lg font-semibold text-(--content-neutral-strong)'>
          Regenerating print files of {orderCount} orders
        </h3>
        <p className='text-sm text-(--content-neutral-medium) mt-1'>It may take a few minutes</p>
      </div>

      <div className='w-full h-1 bg-(--background-neutral-light) rounded-full overflow-hidden'>
        <div
          className='h-full bg-(--background-primary-default) transition-all duration-100 ease-linear'
          style={{ width: `${progress}%` }}
        />
      </div>

      <div className='flex items-center justify-end'>
        <Button variant='outline' color='neutral' size='medium' onPress={onCancel}>
          Cancel
        </Button>
      </div>
    </div>
  );
}
