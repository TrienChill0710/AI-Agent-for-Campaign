'use client';

import { useCallback, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Button from '@/components/system/Button/Button';
import { useGeneralModal } from '@/hooks/useModal.hook';

export function useUnsavedChangesGuard(dirty: boolean) {
  const router = useRouter();
  const { handleOpen, handleClose } = useGeneralModal();
  const hasHistoryGuardRef = useRef(false);
  const isLeavingRef = useRef(false);

  const clearGuard = useCallback(() => {
    hasHistoryGuardRef.current = false;
  }, []);

  const confirmLeave = useCallback(
    ({
      onConfirm,
      onStay,
      primaryAction = 'leave',
      title = 'Leave without saving?',
      message = 'Your changes will be lost if you leave this page.',
      confirmLabel = 'Leave',
      stayLabel = 'Stay',
    }: {
      onConfirm: () => void;
      onStay?: () => void;
      primaryAction?: 'leave' | 'stay';
      title?: string;
      message?: string;
      confirmLabel?: string;
      stayLabel?: string;
    }) => {
      handleOpen({
        isOpen: true,
        title,
        component: (
          <div className='flex flex-col gap-4'>
            <p className='text-sm text-gray-600'>{message}</p>
            <div className='flex gap-3 justify-end'>
              <Button
                variant={primaryAction === 'stay' ? 'fill' : 'outline'}
                color={primaryAction === 'stay' ? 'primary' : 'neutral'}
                size='small'
                onPress={() => {
                  onStay?.();
                  handleClose();
                }}
              >
                {stayLabel}
              </Button>
              <Button
                variant={primaryAction === 'stay' ? 'outline' : 'fill'}
                color={primaryAction === 'stay' ? 'neutral' : 'primary'}
                size='small'
                onPress={() => {
                  clearGuard();
                  handleClose();
                  isLeavingRef.current = true;
                  onConfirm();
                }}
              >
                {confirmLabel}
              </Button>
            </div>
          </div>
        ),
        isCloseIcon: false,
        width: 522,
      });
    },
    [handleOpen, handleClose, clearGuard],
  );

  useEffect(() => {
    if (typeof window === 'undefined' || !dirty || hasHistoryGuardRef.current) return;

    if (!window.history.state?.unsavedChangesGuard) {
      window.history.pushState({ unsavedChangesGuard: true }, '', window.location.href);
    }
    hasHistoryGuardRef.current = true;
  }, [dirty]);

  useEffect(() => {
    if (typeof window === 'undefined' || !dirty) return;

    const handlePopState = () => {
      if (isLeavingRef.current) return;
      hasHistoryGuardRef.current = false;

      confirmLeave({
        onConfirm: () => router.back(),
        onStay: () => {
          window.history.pushState({ unsavedChangesGuard: true }, '', window.location.href);
          hasHistoryGuardRef.current = true;
        },
      });
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [dirty, confirmLeave, router]);

  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (dirty) {
        e.preventDefault();
        return '';
      }
    };

    if (typeof window !== 'undefined') {
      window.addEventListener('beforeunload', handleBeforeUnload);
      return () => window.removeEventListener('beforeunload', handleBeforeUnload);
    }
  }, [dirty]);

  return { clearGuard, confirmLeave };
}
