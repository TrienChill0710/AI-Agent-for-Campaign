'use client';

import { useGeneralModal } from '@/hooks/useModal.hook';
import Dialog from '@/components/system/Dialog/Dialog';
import { useModalStore } from '@/stores/modalStore';

const GeneralModal = () => {
  const { handleClose } = useGeneralModal();
  const generalModalState = useModalStore((s) => s.generalModal);
  return (
    <Dialog.Root
      isOpen={generalModalState.isOpen}
      onOpenChange={(open) => {
        if (!open) handleClose();
      }}
      width={generalModalState.width}
      isDismissable={generalModalState.isDismissable}
      overlayClassName={generalModalState.overlayClassName}
      modalClassName={generalModalState.modalClassName}
    >
      <Dialog.Content aria-label='Dialog'>
        {generalModalState.title && (
          <Dialog.Header
            title={generalModalState.title as string}
            showClose={generalModalState.isCloseIcon}
            onClose={handleClose}
          />
        )}
        <Dialog.Body>
          <div className='p-6'>{generalModalState.component}</div>
        </Dialog.Body>
      </Dialog.Content>
    </Dialog.Root>
  );
};

export default GeneralModal;
