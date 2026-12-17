'use client';

import { useEffect, useState } from 'react';
import { Heading } from 'react-aria-components';
import Button from '@/components/system/Button/Button';
import Dialog from '@/components/system/Dialog/Dialog';
import TextField from '@/components/system/TextField/TextField';

interface CreateFolderModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreate: (title: string) => void | Promise<void>;
  overlayClassName?: string;
}

export default function CreateFolderModal({
  isOpen,
  onClose,
  onCreate,
  overlayClassName,
}: CreateFolderModalProps) {
  const [value, setValue] = useState('');
  const [showEmptyError, setShowEmptyError] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setValue('');
      setShowEmptyError(false);
    }
  }, [isOpen]);

  const handleCreate = () => {
    const nextValue = value.trim();

    if (!nextValue) {
      setShowEmptyError(true);
      return;
    }

    onCreate(nextValue);
  };

  return (
    <Dialog.Root
      isOpen={isOpen}
      onOpenChange={(open) => !open && onClose()}
      width={568}
      overlayClassName={overlayClassName}
    >
      <Dialog.Content>
        <Dialog.Body>
          <div className='flex flex-col gap-4 p-6'>
            <Heading
              slot='title'
              level={2}
              className='t24-semibold m-0 text-(--content-neutral-strong)'
            >
              New folder
            </Heading>
            <TextField
              aria-label='Folder name'
              autoFocus
              maxLength={100}
              placeholder='Your folder name'
              value={value}
              isInvalid={showEmptyError}
              errorMessage={showEmptyError ? 'Name cannot be empty' : undefined}
              onChange={(nextValue) => {
                setValue(nextValue);
                if (showEmptyError) {
                  setShowEmptyError(false);
                }
              }}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  handleCreate();
                }

                if (event.key === 'Escape') {
                  event.preventDefault();
                  onClose();
                }
              }}
            />
          </div>
        </Dialog.Body>
        <Dialog.Footer className='gap-3! border-t-0! pt-0!'>
          <Button variant='outline' color='neutral' size='small' onPress={onClose}>
            Cancel
          </Button>
          <Button variant='fill' color='primary' size='small' onPress={handleCreate}>
            Create
          </Button>
        </Dialog.Footer>
      </Dialog.Content>
    </Dialog.Root>
  );
}
