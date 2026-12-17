'use client';

import Button from '@/components/system/Button/Button';
import { getTransformToolLabel, type TransformTool } from '@/hooks/editor/transformConflict';

interface TransformConflictModalProps {
  conflictingTool: TransformTool;
  onApply: () => void;
  onCancel: () => void;
}

export const TransformConflictModal = ({
  conflictingTool,
  onApply,
  onCancel,
}: TransformConflictModalProps) => {
  const conflictingToolLabel = getTransformToolLabel(conflictingTool);

  return (
    <div className='flex flex-col gap-4'>
      <div className='t24-semibold text-(--content-neutral-strong) tracking-(--tracking-display-tight)'>
        Replace current adjustments?
      </div>
      <p className='text-sm font-normal text-(--content-neutral-medium)'>
        Applying this will reset your existing {conflictingToolLabel} settings.
      </p>
      <div className='flex items-center justify-end gap-3'>
        <Button variant='outline' color='neutral' size='small' onPress={onCancel}>
          Cancel
        </Button>
        <Button
          variant='fill'
          color='primary'
          size='small'
          onPress={onApply}
          className='w-(--width-transform-btn)'
        >
          Apply
        </Button>
      </div>
    </div>
  );
};
