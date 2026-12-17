'use client';

import { useCallback, useInsertionEffect, useRef } from 'react';

/**
 * A callback whose identity never changes and that always calls the latest `callback`.
 * For handlers passed to memoized children that would otherwise re-render whenever the
 * handler's dependencies change (the editor shell on every layer edit). Call it from
 * event handlers, not during render: it runs the callback of the last commit.
 */
export function useStableCallback<Args extends unknown[], Result>(
  callback: (...args: Args) => Result,
): (...args: Args) => Result {
  const callbackRef = useRef(callback);
  // Before any layout effect of this commit (a child's included) can call it.
  useInsertionEffect(() => {
    callbackRef.current = callback;
  });
  return useCallback((...args: Args) => callbackRef.current(...args), []);
}
