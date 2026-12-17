import type { ReactNode } from 'react';

export interface GeneralModalType {
  isOpen?: boolean;
  title: string | ReactNode;
  isCloseIcon?: boolean;
  component?: ReactNode;
  width?: number;
  isDismissable?: boolean;
  overlayClassName?: string;
  modalClassName?: string;
  onClose?: VoidFunction;
  bgColor?: string;
}

export interface DeleteModalType {
  isOpen?: boolean;
  title: string | ReactNode;
  content: string | ReactNode;
  /**
   * Shown between the title and the message: where this asset is already in
   * use, so the cost of deleting is visible before the button is pressed.
   */
  usage?: ReactNode;
  handleDelete?: VoidFunction;
  /** Label of the confirm button; "Delete" when not set. */
  confirmLabel?: string;
  isLoading?: boolean;
}
