'use client';

import { useEffect } from 'react';
import Button from '@/components/system/Button/Button';
import { useGeneralModal } from '@/hooks/useModal.hook';

interface UseDraftRecoveryOptions {
  pendingDraft: { name: string } | null;
  onRestore: () => void;
  onDiscard: () => void;
}

export function useDraftRecovery({
  pendingDraft,
  onRestore,
  onDiscard,
}: UseDraftRecoveryOptions): void {
  const { handleOpen, handleClose } = useGeneralModal();

  useEffect(() => {
    if (!pendingDraft) return;
    const draftName = pendingDraft.name;

    handleOpen({
      isOpen: true,
      title: 'Recover unsaved changes?',
      component: (
        <div className='flex flex-col gap-4'>
          <p className='text-sm text-gray-600'>
            We found unsaved edits{draftName ? ` for "${draftName}"` : ''} from a previous session.
            Would you like to restore them?
          </p>
          <div className='flex gap-3 justify-end'>
            <Button
              variant='outline'
              color='neutral'
              size='small'
              onPress={() => {
                onDiscard();
                handleClose();
              }}
            >
              Discard
            </Button>
            <Button
              variant='fill'
              color='primary'
              size='small'
              onPress={() => {
                onRestore();
                handleClose();
              }}
            >
              Restore
            </Button>
          </div>
        </div>
      ),
      isCloseIcon: false,
      isDismissable: false,
      width: 522,
    });
  }, [pendingDraft, handleOpen, handleClose, onRestore, onDiscard]);
}
