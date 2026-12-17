'use client';

import { useState } from 'react';
import toast from '@/components/system/Toast/Toast';
import { useFlashItems } from '@/hooks/character/useFlashItems';
import { duplicatedMessage } from '@/utils/duplicate.utils';

export interface DuplicateOutcome {
  created: Array<{ id: number }>;
  failed: number;
}

/** `noun` names what the screen copies, for the success toast: "library", "collection"… */
export function useDuplicateFeedback(noun: string) {
  const [busyIds, setBusyIds] = useState<number[]>([]);
  const copies = useFlashItems();

  const run = async (
    ids: Array<number | string>,
    duplicate: () => Promise<Array<{ id: number }> | DuplicateOutcome | undefined>,
  ): Promise<DuplicateOutcome> => {
    setBusyIds(ids.map(Number));
    try {
      const result = await duplicate();
      const outcome = Array.isArray(result)
        ? { created: result, failed: 0 }
        : (result ?? { created: [], failed: 0 });
      if (outcome.created.length) copies.flash(outcome.created.map((copy) => copy.id));
      // A partial failure has its own toast from the duplicate hook.
      if (outcome.created.length && !outcome.failed) {
        toast.success(duplicatedMessage(outcome.created.length, noun));
      }
      return outcome;
    } catch {
      // The duplicate hook has already shown its error toast.
      return { created: [], failed: ids.length };
    } finally {
      setBusyIds([]);
    }
  };

  return {
    run,
    isRunning: busyIds.length > 0,
    isBusy: (id: number | string) => busyIds.includes(Number(id)),
    isFlashing: copies.isFlashing,
    isFirst: copies.isFirst,
  };
}
