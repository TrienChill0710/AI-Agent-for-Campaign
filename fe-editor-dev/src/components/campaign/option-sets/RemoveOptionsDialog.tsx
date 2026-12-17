'use client';

import { Heading } from 'react-aria-components';
import Button from '@/components/system/Button/Button';
import Dialog from '@/components/system/Dialog/Dialog';

interface RemoveOptionsDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export default function RemoveOptionsDialog({
  isOpen,
  onClose,
  onConfirm,
}: RemoveOptionsDialogProps) {
  return (
    <Dialog.Root
      isOpen={isOpen}
      onOpenChange={(open) => !open && onClose()}
      width={520}
      modalClassName='shadow-(--effect-elevation-bottom-100)!'
    >
      <Dialog.Content aria-label='Remove selected options'>
        <div className='flex flex-col gap-4 p-6'>
          <Heading
            slot='title'
            level={2}
            className='m-0 text-(--content-neutral-strong) tracking-(--tracking-display-tight) t24-semibold'
          >
            Remove selected options?
          </Heading>
          <p className='text-(--content-neutral-medium) t14-regular'>
            These options will be removed from this option set. You can add them again anytime from
            Add.
          </p>
          <div className='flex justify-end gap-3'>
            <Button variant='outline' color='neutral' size='small' onPress={onConfirm}>
              Remove
            </Button>
            <Button variant='fill' color='primary' size='small' onPress={onClose}>
              Cancel
            </Button>
          </div>
        </div>
      </Dialog.Content>
    </Dialog.Root>
  );
}
