import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useSingleFlight } from '@/hooks/useSingleFlight';

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe('useSingleFlight', () => {
  it('runs one call at a time and returns busyResult for calls made meanwhile', async () => {
    const pending = deferred<string>();
    const action = vi.fn(() => pending.promise);
    const { result } = renderHook(() => useSingleFlight(action, 'busy'));

    let first!: Promise<string>;
    let second!: Promise<string>;
    act(() => {
      first = result.current();
      second = result.current();
    });

    await expect(second).resolves.toBe('busy');
    expect(action).toHaveBeenCalledTimes(1);

    pending.resolve('done');
    await expect(first).resolves.toBe('done');
  });

  it('allows the next call once the previous one settles, even after a failure', async () => {
    const action = vi
      .fn<(value: number) => Promise<number>>()
      .mockRejectedValueOnce(new Error('boom'))
      .mockResolvedValueOnce(2);
    const { result } = renderHook(() => useSingleFlight(action, -1));

    await expect(result.current(1)).rejects.toThrow('boom');
    await expect(result.current(2)).resolves.toBe(2);
    expect(action).toHaveBeenLastCalledWith(2);
  });
});
