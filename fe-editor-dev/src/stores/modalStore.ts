import { create } from 'zustand';
import type { DeleteModalType, GeneralModalType } from '@/interfaces/modal.interface';

const defaultGeneralModal: GeneralModalType = {
  isOpen: false,
  title: '',
  isCloseIcon: false,
  component: undefined,
  width: 1040,
  isDismissable: true,
  overlayClassName: undefined,
  modalClassName: undefined,
  onClose: undefined,
};

const defaultDeleteModal: DeleteModalType = {
  isOpen: false,
  title: '',
  content: '',
};

export interface ModalStoreState {
  generalModal: GeneralModalType;
  deleteModal: DeleteModalType;
}

export const useModalStore = create<ModalStoreState>(() => ({
  generalModal: { ...defaultGeneralModal },
  deleteModal: { ...defaultDeleteModal },
}));
