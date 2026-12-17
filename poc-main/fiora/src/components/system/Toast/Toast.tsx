'use client';

import { AlertTriangle, CircleCheck, CircleX } from 'lucide-react';
import { toast as sonnerToast, Toaster } from 'sonner';
import styles from '@/styles/system/Toast.module.css';

// ── Types ──────────────────────────────────────────────────────────────────
export type ToastState = 'danger' | 'warn' | 'success';

export interface ToastAction {
  label: string;
  onClick: () => void;
}

export interface ToastCloseOptions {
  /** Runs once the toast is gone, whether it timed out or was dismissed. */
  onClose?: () => void;
}

/** The handler runs before the dismiss so an Undo lands ahead of `onClose`. */
function ActionButton({ id, action }: { id: string | number; action: ToastAction }) {
  return (
    <button
      type='button'
      className={styles.action}
      onClick={() => {
        action.onClick();
        sonnerToast.dismiss(id);
      }}
    >
      {action.label}
    </button>
  );
}

// ── Helper functions (same API as before) ──────────────────────────────────
export const toast = {
  success: (
    title: string,
    description?: string,
    action?: ToastAction,
    options?: ToastCloseOptions,
  ) =>
    sonnerToast.custom(
      (id) => (
        <div className={styles.toast}>
          <CircleCheck
            size={20}
            className={`${styles.icon} ${styles.iconSuccess}`}
            aria-hidden='true'
          />
          <div className={styles.textGroup}>
            <div className={styles.title}>{title}</div>
            {description && <div className={styles.description}>{description}</div>}
          </div>
          {action && <ActionButton id={id} action={action} />}
        </div>
      ),
      { duration: 5000, onAutoClose: options?.onClose, onDismiss: options?.onClose },
    ),

  warn: (title: string, description?: string) =>
    sonnerToast.custom(
      () => (
        <div className={styles.toast}>
          <AlertTriangle
            size={20}
            className={`${styles.icon} ${styles.iconWarn}`}
            aria-hidden='true'
          />
          <div className={styles.textGroup}>
            <div className={styles.title}>{title}</div>
            {description && <div className={styles.description}>{description}</div>}
          </div>
        </div>
      ),
      { duration: 5000 },
    ),

  danger: (title: string, description?: string, action?: ToastAction) =>
    sonnerToast.custom(
      (id) => (
        <div className={styles.toast}>
          <CircleX size={20} className={`${styles.icon} ${styles.iconDanger}`} aria-hidden='true' />
          <div className={styles.textGroup}>
            <div className={styles.title}>{title}</div>
            {description && <div className={styles.description}>{description}</div>}
          </div>
          {action && <ActionButton id={id} action={action} />}
        </div>
      ),
      { duration: 5000 },
    ),
};

// ── Toast position type ────────────────────────────────────────────────────
export type ToastPosition =
  | 'top-left'
  | 'top-center'
  | 'top-right'
  | 'bottom-left'
  | 'bottom-center'
  | 'bottom-right';

// ── Toaster (place in layout) ──────────────────────────────────────────────
export function MIToastRegion({ position = 'bottom-right' }: { position?: ToastPosition }) {
  return <Toaster position={position} gap={8} visibleToasts={3} />;
}

export default toast;
