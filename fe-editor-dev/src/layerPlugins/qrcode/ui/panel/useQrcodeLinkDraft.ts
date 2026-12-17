'use client';

import { useCallback, useRef, useState } from 'react';
import toast from '@/components/system/Toast/Toast';

/**
 * Text draft of a QR link field, committed on Enter or blur. Enter is followed by a blur
 * with the same draft, so `reject` toasts a given draft once instead of twice.
 */
export function useQrcodeLinkDraft(initial: string) {
  const [draft, setDraftState] = useState(initial);
  const rejected = useRef<string | null>(null);

  const setDraft = useCallback((next: string) => {
    rejected.current = null;
    setDraftState(next);
  }, []);

  const reject = useCallback(
    (title: string, message: string) => {
      if (rejected.current === draft) return;
      rejected.current = draft;
      toast.danger(title, message);
    },
    [draft],
  );

  return { draft, setDraft, reject };
}
