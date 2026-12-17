'use client';

/**
 * Unsaved-changes guard for the Storefront Settings page.
 *
 * Scoped to this page on purpose, so the shared `useUnsavedChangesGuard` (used
 * by the mockup / artwork editors and campaign modals) is left untouched.
 * Only its "Leave without saving?" dialog is reused — with `dirty = false`,
 * which keeps the shared hook out of history and `popstate` entirely.
 *
 * Why not the shared guard as-is: while dirty it pushes a history entry for the
 * page, and confirming Leave with `router.back()` only popped that entry — the
 * URL stayed put and its `popstate` listener reopened the dialog. Here:
 * - the guard entries on the stack are counted, and `goBack` steps over them;
 * - once Leave is chosen, `popstate` / `beforeunload` no longer challenge the
 *   navigation that follows.
 */

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef } from 'react';
import { useUnsavedChangesGuard } from '@/hooks/editor/useUnsavedChangesGuard';

interface ConfirmLeaveOptions {
  onConfirm: () => void;
  onStay?: () => void;
}

export interface UseStorefrontSettingsLeaveGuardResult {
  /** Disarms the guard (after a save) — the next exit is not challenged. */
  clearGuard: () => void;
  /** Opens the shared "Leave without saving?" dialog. */
  confirmLeave: (options: ConfirmLeaveOptions) => void;
  /** History back to the page before this one, past this page's guard entries. */
  goBack: () => void;
}

export default function useStorefrontSettingsLeaveGuard(
  dirty: boolean,
): UseStorefrontSettingsLeaveGuardResult {
  const router = useRouter();
  // Dialog only: `false` keeps the shared hook from touching history.
  const { confirmLeave: openLeaveDialog } = useUnsavedChangesGuard(false);

  const hasGuardEntryRef = useRef(false);
  /* Guard entries still on the stack. `clearGuard` disarms the guard but cannot
     remove its entry, so a later dirty spell can stack another one. */
  const guardEntryCountRef = useRef(0);
  const isLeavingRef = useRef(false);

  const pushGuardEntry = useCallback(() => {
    window.history.pushState({ unsavedChangesGuard: true }, '', window.location.href);
    hasGuardEntryRef.current = true;
    guardEntryCountRef.current += 1;
  }, []);

  const clearGuard = useCallback(() => {
    hasGuardEntryRef.current = false;
  }, []);

  /* With no earlier entry to return to (page opened directly), go home. */
  const goBack = useCallback(() => {
    isLeavingRef.current = true;
    const steps = guardEntryCountRef.current + 1;
    guardEntryCountRef.current = 0;
    if (window.history.length > steps) {
      window.history.go(-steps);
    } else {
      router.push('/');
    }
  }, [router]);

  const confirmLeave = useCallback(
    ({ onConfirm, onStay }: ConfirmLeaveOptions) => {
      openLeaveDialog({
        onConfirm: () => {
          isLeavingRef.current = true;
          clearGuard();
          onConfirm();
        },
        onStay,
      });
    },
    [openLeaveDialog, clearGuard],
  );

  useEffect(() => {
    if (!dirty || hasGuardEntryRef.current) return;
    pushGuardEntry();
  }, [dirty, pushGuardEntry]);

  useEffect(() => {
    if (!dirty) return;

    const handlePopState = () => {
      // Our own leave navigation, already confirmed — let it through.
      if (isLeavingRef.current) return;

      // The browser's Back just popped one guard entry.
      hasGuardEntryRef.current = false;
      guardEntryCountRef.current = Math.max(0, guardEntryCountRef.current - 1);
      confirmLeave({ onConfirm: goBack, onStay: pushGuardEntry });
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [dirty, confirmLeave, goBack, pushGuardEntry]);

  useEffect(() => {
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (dirty && !isLeavingRef.current) {
        event.preventDefault();
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [dirty]);

  return { clearGuard, confirmLeave, goBack };
}
