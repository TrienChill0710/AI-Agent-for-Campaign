'use client';

import { useCallback, useRef } from 'react';

/**
 * Coalesce rapid per-tick callbacks (pointermove, dragmove, wheel) into a
 * single `requestAnimationFrame` flush. The latest args are kept in a ref and
 * only the last invocation per frame runs.
 *
 * Returns:
 *  - `schedule`: stable callback — call every tick with the latest args.
 *  - `flush`:   stable callback — run the pending callback synchronously right
 *                now (use in dragEnd/transformEnd before commitCanvas so the
 *                store sees the final value and no rAF fires after unmount).
 *  - `cancel`:  stable callback — drop the pending rAF without running.
 *
 * The `fn` is stored in a ref so `schedule` is stable and always calls the
 * latest closure (no stale-closure bug, no deps churn).
 */
export function useRafBatchedCallback<Args extends unknown[]>(
  fn: (...args: Args) => void,
): {
  schedule: (...args: Args) => void;
  flush: () => void;
  cancel: () => void;
} {
  const fnRef = useRef(fn);
  fnRef.current = fn;

  const rafRef = useRef<number | null>(null);
  const pendingArgsRef = useRef<Args | null>(null);

  const run = useCallback(() => {
    rafRef.current = null;
    const args = pendingArgsRef.current;
    pendingArgsRef.current = null;
    if (args !== null) {
      fnRef.current(...args);
    }
  }, []);

  const schedule = useCallback(
    (...args: Args) => {
      pendingArgsRef.current = args;
      if (rafRef.current === null) {
        rafRef.current = requestAnimationFrame(run);
      }
    },
    [run],
  );

  const flush = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    const args = pendingArgsRef.current;
    pendingArgsRef.current = null;
    if (args !== null) {
      fnRef.current(...args);
    }
  }, []);

  const cancel = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    pendingArgsRef.current = null;
  }, []);

  return { schedule, flush, cancel };
}
