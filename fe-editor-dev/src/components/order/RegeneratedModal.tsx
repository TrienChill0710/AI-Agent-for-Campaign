'use client';

import { CircleCheck } from 'lucide-react';
import Button from '@/components/system/Button/Button';

interface RegeneratedModalProps {
  orderCount: number;
  onDownload: () => void;
  onClose: () => void;
}

export default function RegeneratedModal({
  orderCount,
  onDownload,
  onClose,
}: RegeneratedModalProps) {
  return (
    <div className='flex flex-col items-start gap-4'>
      <div className='flex flex-col items-start gap-4'>
        <div className='flex items-center gap-3'>
          <CircleCheck size={32} className='text-(--content-success-default)' />
          <h3 className='t24-semibold text-(--content-neutral-strong)'>Print files regenerated</h3>
        </div>
        <p className='text-sm text-(--content-neutral-medium)'>
          Print files for {orderCount} orders have been successfully regenerated and are now ready
          for download.
        </p>
      </div>
      <div className='flex items-center justify-end gap-3 w-full mt-2'>
        <Button variant='outline' color='neutral' size='small' onPress={onDownload}>
          Download
        </Button>
        <Button variant='outline' color='neutral' size='small' onPress={onClose}>
          Close
        </Button>
      </div>
    </div>
  );
}
