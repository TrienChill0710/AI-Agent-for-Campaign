import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  type BakedContentCache,
  type BakedContentResult,
  DEGRADED_RETRY_DELAYS_MS,
} from '@/lib/artwork/bakedContentCache';
import type { BakedLayerContent } from '@/lib/artwork/bakedLayerSpec';
import { useBakedLayerContent } from '../useBakedLayerContent';

/** Stand-in content: the hook only passes it through, so any distinct object works. */
const contentFor = (key: string) => ({ key }) as unknown as BakedLayerContent;

const cacheWith = (entries: Record<string, BakedLayerContent> = {}): BakedContentCache => ({
  peek: (key) => entries[key] ?? null,
  load: (_key, bake) => bake(),
});

/** A load whose promise the test settles, to order results by hand. */
function deferredLoad() {
  const pending: { key: string; resolve: (r: BakedContentResult) => void }[] = [];
  const load = (key: string) => () =>
    new Promise<BakedContentResult>((resolve) => pending.push({ key, resolve }));
  return { pending, load };
}

const render = (
  cache: BakedContentCache,
  makeLoad: (key: string) => () => Promise<BakedContentResult>,
) =>
  renderHook(({ cacheKey }) => useBakedLayerContent(cacheKey, cache, makeLoad(cacheKey), 'Test'), {
    initialProps: { cacheKey: 'a' },
  });

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('useBakedLayerContent', () => {
  it('starts from the cache and bakes nothing on a hit', () => {
    const makeLoad = vi.fn(() => vi.fn(async () => ({ content: null })));
    const { result } = render(cacheWith({ a: contentFor('a') }), makeLoad);
    expect(result.current).toEqual(contentFor('a'));
    expect(makeLoad.mock.results.every((r) => r.value.mock.calls.length === 0)).toBe(true);
  });

  it('switches to a cached key at once, without baking', async () => {
    const calls: string[] = [];
    const makeLoad = (key: string) => async () => {
      calls.push(key);
      return { content: contentFor(key) };
    };
    const { result, rerender } = render(cacheWith({ b: contentFor('b') }), makeLoad);
    await act(async () => {});
    rerender({ cacheKey: 'b' });
    await act(async () => {});
    expect(result.current).toEqual(contentFor('b'));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(200);
    });
    expect(calls).toEqual(['a']);
  });

  it('bakes with the latest load and passes null content through', async () => {
    const used: string[] = [];
    const cache = cacheWith();
    const { result, rerender } = renderHook(
      ({ cacheKey, version }) =>
        useBakedLayerContent(
          cacheKey,
          cache,
          async () => {
            used.push(`${cacheKey}@${version}`);
            return { content: cacheKey === 'b' ? null : contentFor(cacheKey) };
          },
          'Test',
        ),
      { initialProps: { cacheKey: 'a', version: 1 } },
    );
    await act(async () => {});
    rerender({ cacheKey: 'b', version: 1 });
    // A new load (the layer moved) during the debounce: the bake must use it.
    rerender({ cacheKey: 'b', version: 2 });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(200);
    });
    expect(used).toEqual(['a@1', 'b@2']);
    // QR: content too long → the baker returns null, and so does the hook.
    expect(result.current).toBeNull();
  });

  it('bakes the first key at once and debounces later keys', async () => {
    const calls: string[] = [];
    const makeLoad = (key: string) => async () => {
      calls.push(key);
      return { content: contentFor(key) };
    };
    const { result, rerender } = render(cacheWith(), makeLoad);
    await act(async () => {});
    expect(calls).toEqual(['a']);
    expect(result.current).toEqual(contentFor('a'));

    rerender({ cacheKey: 'b' });
    rerender({ cacheKey: 'c' });
    await act(async () => {});
    expect(calls).toEqual(['a']);
    // The old content stays shown until the new one is ready.
    expect(result.current).toEqual(contentFor('a'));

    await act(async () => {
      await vi.advanceTimersByTimeAsync(200);
    });
    // Only the last key of the burst is baked.
    expect(calls).toEqual(['a', 'c']);
    expect(result.current).toEqual(contentFor('c'));
  });

  it('drops a result that arrives for an outdated key', async () => {
    const { pending, load } = deferredLoad();
    const { result, rerender } = render(cacheWith(), load);
    await act(async () => {});
    rerender({ cacheKey: 'b' });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(200);
    });
    expect(pending.map((p) => p.key)).toEqual(['a', 'b']);

    await act(async () => pending[1].resolve({ content: contentFor('b') }));
    await act(async () => pending[0].resolve({ content: contentFor('a') }));
    expect(result.current).toEqual(contentFor('b'));
  });

  it('re-bakes a degraded result until it comes back whole, showing the fallback meanwhile', async () => {
    const results: BakedContentResult[] = [
      { content: contentFor('fallback-1'), degraded: true },
      { content: contentFor('fallback-2'), degraded: true },
      { content: contentFor('whole') },
    ];
    const load = vi.fn(async () => results.shift() ?? { content: contentFor('extra') });
    const { result } = render(cacheWith(), () => load);
    await act(async () => {});
    expect(result.current).toEqual(contentFor('fallback-1'));

    await act(async () => {
      await vi.advanceTimersByTimeAsync(DEGRADED_RETRY_DELAYS_MS[0]);
    });
    expect(result.current).toEqual(contentFor('fallback-2'));

    await act(async () => {
      await vi.advanceTimersByTimeAsync(DEGRADED_RETRY_DELAYS_MS[1]);
    });
    expect(result.current).toEqual(contentFor('whole'));

    // Whole: no more retries.
    await act(async () => {
      await vi.advanceTimersByTimeAsync(60_000);
    });
    expect(load).toHaveBeenCalledTimes(3);
  });

  it('stops re-baking a degraded result after the last back-off step', async () => {
    const load = vi.fn(async () => ({ content: contentFor('fallback'), degraded: true }));
    render(cacheWith(), () => load);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(120_000);
    });
    expect(load).toHaveBeenCalledTimes(DEGRADED_RETRY_DELAYS_MS.length + 1);
  });

  it('cancels a pending degraded retry when the key changes', async () => {
    const calls: string[] = [];
    const makeLoad = (key: string) => async () => {
      calls.push(key);
      return { content: contentFor(key), degraded: key === 'a' };
    };
    const { result, rerender } = render(cacheWith(), makeLoad);
    await act(async () => {});
    rerender({ cacheKey: 'b' });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(60_000);
    });
    expect(calls).toEqual(['a', 'b']);
    expect(result.current).toEqual(contentFor('b'));
  });

  it('cancels a pending degraded retry on unmount', async () => {
    const load = vi.fn(async () => ({ content: contentFor('fallback'), degraded: true }));
    const { unmount } = render(cacheWith(), () => load);
    await act(async () => {});
    unmount();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(60_000);
    });
    expect(load).toHaveBeenCalledTimes(1);
  });

  it('drops a degraded retry still in flight when the key changes', async () => {
    const { pending, load } = deferredLoad();
    const { result, rerender } = render(cacheWith(), load);
    await act(async () => {});
    await act(async () =>
      pending[0].resolve({ content: contentFor('a-fallback'), degraded: true }),
    );
    // The retry for `a` starts and stays in flight.
    await act(async () => {
      await vi.advanceTimersByTimeAsync(DEGRADED_RETRY_DELAYS_MS[0]);
    });
    expect(pending).toHaveLength(2);

    rerender({ cacheKey: 'b' });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(200);
    });
    await act(async () => pending[2].resolve({ content: contentFor('b') }));
    await act(async () => pending[1].resolve({ content: contentFor('a-whole') }));
    expect(result.current).toEqual(contentFor('b'));
  });

  it('keeps the last content when a bake fails', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    let fail = false;
    const makeLoad = (key: string) => async () => {
      if (fail) throw new Error('no font');
      return { content: contentFor(key) };
    };
    const { result, rerender } = render(cacheWith(), makeLoad);
    await act(async () => {});
    fail = true;
    rerender({ cacheKey: 'b' });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(200);
    });
    expect(result.current).toEqual(contentFor('a'));
    expect(error).toHaveBeenCalledWith('Test bake failed', expect.any(Error));
  });
});
