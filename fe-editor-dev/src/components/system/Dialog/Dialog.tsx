'use client';

import { X } from 'lucide-react';
import type { ReactNode } from 'react';
import type { DialogProps as RACDialogProps } from 'react-aria-components';
import {
  DialogTrigger,
  Modal,
  ModalOverlay,
  Dialog as RACDialog,
  Heading,
} from 'react-aria-components';
import IconButton from '@/components/system/IconButton/IconButton';
import styles from '@/styles/system/Dialog.module.css';

// ── Types ──────────────────────────────────────────────────────────────
export interface DialogProps {
  /** Controlled open state */
  isOpen?: boolean;
  /** Called when the dialog should close */
  onOpenChange?: (isOpen: boolean) => void;
  /** Dialog width in pixels */
  width?: number;
  /** Whether the dialog is dismissable by clicking outside */
  isDismissable?: boolean;
  /** Additional className for overlay */
  overlayClassName?: string;
  /** Additional className for modal container */
  modalClassName?: string;
  children: ReactNode;
}

export interface DialogContentProps extends Omit<RACDialogProps, 'className'> {
  className?: string;
  /**
   * Lets a dialog whose own content floats past its edge — a picker anchored
   * under a swatch, say — opt out of the clipping the rest rely on.
   */
  overflow?: 'hidden' | 'visible';
}

export interface DialogHeaderProps {
  title: string;
  /** Override close button. Pass `false` to hide it. */
  showClose?: boolean;
  onClose?: () => void;
  children?: ReactNode;
}

export interface DialogBodyProps {
  children: ReactNode;
  className?: string;
}

export interface DialogFooterProps {
  children: ReactNode;
  className?: string;
}

// ── Root (controlled overlay) ──────────────────────────────────────────
export function DialogRoot({
  isOpen,
  onOpenChange,
  width,
  isDismissable = true,
  overlayClassName,
  modalClassName,
  children,
}: DialogProps) {
  return (
    <ModalOverlay
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      isDismissable={isDismissable}
      className={[styles.overlay, overlayClassName].filter(Boolean).join(' ')}
    >
      <Modal
        className={[styles.modal, modalClassName].filter(Boolean).join(' ')}
        style={width ? { width } : undefined}
      >
        {children}
      </Modal>
    </ModalOverlay>
  );
}

// ── Content (wraps react-aria Dialog for focus management) ─────────────
export function DialogContent({
  className,
  overflow = 'hidden',
  children,
  ...props
}: DialogContentProps) {
  return (
    <RACDialog
      {...props}
      className={className}
      style={{
        outline: 'none',
        display: 'flex',
        flexDirection: 'column',
        flex: 1,
        overflow,
      }}
    >
      {children}
    </RACDialog>
  );
}

// ── Header ─────────────────────────────────────────────────────────────
export function DialogHeader({ title, showClose = true, onClose, children }: DialogHeaderProps) {
  return (
    <div className={styles.header}>
      <Heading slot='title' level={2} className={styles.title}>
        {title}
      </Heading>
      {children}
      {showClose && (
        <IconButton size='24' icon={<X size={16} />} onPress={onClose} aria-label='Close' />
      )}
    </div>
  );
}

// ── Body ───────────────────────────────────────────────────────────────
export function DialogBody({ children, className }: DialogBodyProps) {
  return <div className={[styles.body, className].filter(Boolean).join(' ')}>{children}</div>;
}

// ── Footer ─────────────────────────────────────────────────────────────
export function DialogFooter({ children, className }: DialogFooterProps) {
  return <div className={[styles.footer, className].filter(Boolean).join(' ')}>{children}</div>;
}

// ── Re-exports ─────────────────────────────────────────────────────────
export { DialogTrigger };

// Default export for convenience
const Dialog = {
  Root: DialogRoot,
  Content: DialogContent,
  Header: DialogHeader,
  Body: DialogBody,
  Footer: DialogFooter,
  Trigger: DialogTrigger,
};

export default Dialog;
