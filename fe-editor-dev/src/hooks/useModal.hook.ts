import { useModalStore } from '@/stores/modalStore';
import type { DeleteModalType, GeneralModalType } from '@/interfaces/modal.interface';
import { useCallback } from 'react';

export const useGeneralModal = () => {
  const handleOpen = useCallback(
    ({
      isOpen = true,
      title,
      isCloseIcon = true,
      component,
      width = 1040,
      isDismissable = true,
      overlayClassName,
      modalClassName,
      onClose = () => {},
    }: GeneralModalType) => {
      useModalStore.setState((s) => ({
        generalModal: {
          ...s.generalModal,
          title,
          isOpen,
          isCloseIcon,
          component,
          width,
          isDismissable,
          overlayClassName,
          modalClassName,
          onClose,
        },
      }));
    },
    [],
  );

  const handleClose = useCallback(() => {
    const { onClose } = useModalStore.getState().generalModal;
    useModalStore.setState((s) => ({
      generalModal: {
        ...s.generalModal,
        component: undefined,
        isOpen: false,
        overlayClassName: undefined,
        modalClassName: undefined,
      },
    }));
    onClose?.();
  }, []);

  return { handleOpen, handleClose };
};

export const useDeleteModal = () => {
  const handleOpen = ({ title, content, usage, handleDelete, confirmLabel }: DeleteModalType) => {
    useModalStore.setState((s) => ({
      deleteModal: {
        ...s.deleteModal,
        isOpen: true,
        title,
        content,
        usage,
        handleDelete,
        confirmLabel,
      },
    }));
  };
  const handleClose = () => {
    useModalStore.setState((s) => ({
      deleteModal: {
        ...s.deleteModal,
        isOpen: false,
      },
    }));
  };
  const setLoading = (isLoading: boolean) => {
    useModalStore.setState((s) => ({
      deleteModal: {
        ...s.deleteModal,
        isLoading,
      },
    }));
  };
  return { handleOpen, handleClose, setLoading };
};
