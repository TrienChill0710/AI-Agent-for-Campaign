import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useRuntimePluginsReady } from '@/hooks/artwork/useRuntimePluginsReady';

const mocks = vi.hoisted(() => ({ loaded: true, prepare: vi.fn() }));

vi.mock('@/lib/artwork/runtimePlugins/prepare', () => ({
  prepareRuntimePluginsFor: mocks.prepare,
  runtimePluginPinsLoaded: () => mocks.loaded,
}));

beforeEach(() => {
  mocks.loaded = true;
  mocks.prepare.mockReset();
  mocks.prepare.mockResolvedValue(undefined);
});

describe('useRuntimePluginsReady', () => {
  it('is false without a value', () => {
    expect(renderHook(() => useRuntimePluginsReady(undefined)).result.current).toBe(false);
  });

  it('is true at once when every pinned version is loaded', () => {
    const { result } = renderHook(() => useRuntimePluginsReady({ id: 1 }));
    expect(result.current).toBe(true);
    expect(mocks.prepare).not.toHaveBeenCalled();
  });

  it('becomes true once loading the pinned versions settles', async () => {
    mocks.loaded = false;
    let settle = () => {};
    mocks.prepare.mockReturnValue(
      new Promise<void>((resolve) => {
        settle = resolve;
      }),
    );
    const value = { id: 2 };
    const { result } = renderHook(() => useRuntimePluginsReady(value));
    expect(result.current).toBe(false);
    expect(mocks.prepare).toHaveBeenCalledWith([value]);
    settle();
    await waitFor(() => expect(result.current).toBe(true));
  });
});
