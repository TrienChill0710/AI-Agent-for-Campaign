'use client';

import { useCallback, useRef } from 'react';

/**
 * Wraps an async action so only one call runs at a time: a call made while one
 * is in flight returns `busyResult` without running. Uses a ref (not state) so
 * two calls in the same tick — Enter + click, double click — can't both start.
 */
export function useSingleFlight<Args extends unknown[], Result>(
  action: (...args: Args) => Promise<Result>,
  busyResult: Result,
): (...args: Args) => Promise<Result> {
  const isRunningRef = useRef(false);
  return useCallback(
    async (...args: Args) => {
      if (isRunningRef.current) return busyResult;
      isRunningRef.current = true;
      try {
        return await action(...args);
      } finally {
        isRunningRef.current = false;
      }
    },
    [action, busyResult],
  );
}
