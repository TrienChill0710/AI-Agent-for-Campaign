'use client';

import { useDeleteModal } from '@/hooks/useModal.hook';
import Dialog from '@/components/system/Dialog/Dialog';
import Button from '@/components/system/Button/Button';
import { useModalStore } from '@/stores/modalStore';

const DeleteModal = () => {
  const { handleClose } = useDeleteModal();
  const deleteModal = useModalStore((s) => s.deleteModal);

  return (
    <Dialog.Root
      isOpen={deleteModal.isOpen}
      onOpenChange={(open) => {
        if (!open && !deleteModal.isLoading) handleClose();
      }}
      width={522}
      isDismissable={false}
    >
      <Dialog.Content aria-label='Confirm delete'>
        <Dialog.Body>
          <div className='flex flex-col gap-4 p-6'>
            <div className='t24-semibold text-(--content-neutral-strong)'>{deleteModal.title}</div>
            {deleteModal.usage}
            <div className='text-sm font-normal text-(--content-neutral-medium)'>
              {deleteModal.content}
            </div>
          </div>
        </Dialog.Body>
        <Dialog.Footer className='border-t-0! pt-0! gap-3!'>
          <Button
            variant='outline'
            color='neutral'
            size='small'
            isDisabled={deleteModal.isLoading}
            onPress={handleClose}
          >
            Cancel
          </Button>
          <Button
            variant='fill'
            color='primary'
            size='small'
            isDisabled={deleteModal.isLoading}
            onPress={deleteModal.handleDelete}
          >
            {deleteModal.isLoading && (
              <span
                aria-hidden='true'
                className='size-4 animate-spin rounded-full border-2 border-current border-t-transparent'
              />
            )}
            {deleteModal.confirmLabel ?? 'Delete'}
          </Button>
        </Dialog.Footer>
      </Dialog.Content>
    </Dialog.Root>
  );
};

export default DeleteModal;
