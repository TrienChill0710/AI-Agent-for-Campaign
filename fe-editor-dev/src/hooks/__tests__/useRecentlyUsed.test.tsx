import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { useRecentlyUsed } from '@/hooks/useRecentlyUsed';

const QUERY_KEY = ['recently-used', 'test'] as const;
const keyOf = (item: string) => item;

function setup(server: string[], save: (item: string) => Promise<unknown>) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const fetch = vi.fn(async () => [...server]);
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const view = renderHook(
    () => useRecentlyUsed({ queryKey: QUERY_KEY, fetch, save, keyOf, max: 3 }),
    { wrapper },
  );
  return { view, fetch };
}

describe('useRecentlyUsed', () => {
  it('shows a use at the top at once, then reads the list back from the server', async () => {
    const server = ['#111111', '#222222'];
    let finishSave: () => void = () => undefined;
    const save = vi.fn(
      (item: string) =>
        new Promise<void>((resolve) => {
          finishSave = () => {
            const at = server.indexOf(item);
            if (at >= 0) server.splice(at, 1);
            server.unshift(item);
            resolve();
          };
        }),
    );
    const { view, fetch } = setup(server, save);
    await waitFor(() => expect(view.result.current.items).toEqual(['#111111', '#222222']));

    act(() => view.result.current.push('#222222'));
    await waitFor(() => expect(view.result.current.items).toEqual(['#222222', '#111111']));
    expect(save).toHaveBeenCalledWith('#222222');
    expect(fetch).toHaveBeenCalledTimes(1);

    await act(async () => finishSave());
    await waitFor(() => expect(fetch).toHaveBeenCalledTimes(2));
    expect(view.result.current.items).toEqual(['#222222', '#111111']);
  });

  it('keeps the list when recording fails, without throwing', async () => {
    const save = vi.fn(async () => {
      throw new Error('offline');
    });
    const { view } = setup(['#111111', '#222222', '#333333'], save);
    await waitFor(() => expect(view.result.current.items).toHaveLength(3));

    act(() => view.result.current.push('#444444'));
    await waitFor(() => expect(save).toHaveBeenCalled());
    await waitFor(() =>
      expect(view.result.current.items).toEqual(['#111111', '#222222', '#333333']),
    );
  });

  it('removes an item from the shown list', async () => {
    const { view } = setup(['#111111', '#222222'], async () => undefined);
    await waitFor(() => expect(view.result.current.items).toHaveLength(2));

    act(() => view.result.current.remove('#111111'));
    await waitFor(() => expect(view.result.current.items).toEqual(['#222222']));
  });
});
