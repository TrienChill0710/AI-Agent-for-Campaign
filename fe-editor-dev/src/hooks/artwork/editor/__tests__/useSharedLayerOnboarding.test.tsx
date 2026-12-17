import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ARTWORK_ONBOARDING_STORAGE_KEY } from '@/constants/editor.constants';
import {
  SHARED_LAYER_ONBOARDING_QUERY_KEY,
  useSharedLayerOnboarding,
} from '@/hooks/artwork/editor/useSharedLayerOnboarding';
import { useSharedLayerOnboardingStore } from '@/stores/sharedLayerOnboardingStore';

const api = {
  fetchSeen: vi.fn<() => Promise<boolean>>(),
  markSeen: vi.fn<() => Promise<void>>(),
};

vi.mock('@/lib/artwork/sharedLayerOnboardingApi', () => ({
  fetchSharedLayerOnboardingSeen: () => api.fetchSeen(),
  markSharedLayerOnboardingSeen: () => api.markSeen(),
}));

const onboardingStore = () => useSharedLayerOnboardingStore.getState();

function setup(seen: boolean | 'pending' = false) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  if (seen === 'pending') api.fetchSeen.mockReturnValue(new Promise(() => {}));
  else api.fetchSeen.mockResolvedValue(seen);
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  const rendered = renderHook(() => useSharedLayerOnboarding(), { wrapper });
  return { ...rendered, queryClient };
}

async function settled(queryClient: QueryClient, seen: boolean) {
  await waitFor(() =>
    expect(queryClient.getQueryData(SHARED_LAYER_ONBOARDING_QUERY_KEY)).toBe(seen),
  );
}

const hover = () => act(() => onboardingStore().requestHoverOnboarding());

beforeEach(() => {
  localStorage.clear();
  api.fetchSeen.mockReset();
  api.markSeen.mockReset();
  api.markSeen.mockResolvedValue(undefined);
  useSharedLayerOnboardingStore.setState({
    isPanelOpen: false,
    hoverRequestCount: 0,
    createdTooltip: null,
  });
});

describe('useSharedLayerOnboarding — hover-triggered panel', () => {
  it('opens the panel on a hover request once the server says the user has not seen it', async () => {
    const { result, queryClient } = setup(false);
    await settled(queryClient, false);

    hover();

    expect(result.current.isPanelOpen).toBe(true);
  });

  it('ignores hover requests when the onboarding was already seen or is still loading', async () => {
    const seen = setup(true);
    await settled(seen.queryClient, true);
    hover();
    expect(seen.result.current.isPanelOpen).toBe(false);
    seen.unmount();

    const pending = setup('pending');
    hover();
    expect(pending.result.current.isPanelOpen).toBe(false);
  });

  it('does not re-open the panel for a hover that happened before the answer arrived', async () => {
    const { result, queryClient } = setup(false);
    hover();
    await settled(queryClient, false);

    expect(result.current.isPanelOpen).toBe(false);

    hover();
    expect(result.current.isPanelOpen).toBe(true);
  });
});

describe('useSharedLayerOnboarding — Got it', () => {
  it('closes the panel, caches seen and tells the server', async () => {
    const { result, queryClient } = setup(false);
    await settled(queryClient, false);
    hover();

    act(() => result.current.gotIt());

    expect(result.current.isPanelOpen).toBe(false);
    expect(queryClient.getQueryData(SHARED_LAYER_ONBOARDING_QUERY_KEY)).toBe(true);
    expect(api.markSeen).toHaveBeenCalledTimes(1);

    hover();
    expect(result.current.isPanelOpen).toBe(false);
  });

  it('rolls the cache back when the server call fails', async () => {
    api.markSeen.mockRejectedValue(new Error('offline'));
    const { result, queryClient } = setup(false);
    await settled(queryClient, false);

    act(() => result.current.gotIt());

    await settled(queryClient, false);
    hover();
    expect(result.current.isPanelOpen).toBe(true);
  });

  it('does not call the server again when already seen', async () => {
    const { result, queryClient } = setup(true);
    await settled(queryClient, true);
    act(() => onboardingStore().openPanel());

    act(() => result.current.gotIt());

    expect(result.current.isPanelOpen).toBe(false);
    expect(api.markSeen).not.toHaveBeenCalled();
  });
});

describe('useSharedLayerOnboarding — dismiss for the session', () => {
  it('closes the panel and stops hover requests until remount', async () => {
    const first = setup(false);
    await settled(first.queryClient, false);
    hover();
    expect(first.result.current.isPanelOpen).toBe(true);

    act(() => first.result.current.dismissForSession());
    expect(first.result.current.isPanelOpen).toBe(false);
    hover();
    expect(first.result.current.isPanelOpen).toBe(false);
    expect(api.markSeen).not.toHaveBeenCalled();
    first.unmount();

    const second = setup(false);
    await settled(second.queryClient, false);
    hover();
    expect(second.result.current.isPanelOpen).toBe(true);
  });
});

describe('useSharedLayerOnboarding — created tooltip', () => {
  it('targets the first shared layer until the tooltip is dismissed once', async () => {
    const { result } = setup(false);

    act(() => result.current.onFirstShare('board-1', 'txt'));
    expect(result.current.createdTooltip).toEqual({ layoutId: 'board-1', layerId: 'txt' });

    act(() => result.current.dismissCreatedTooltip());
    expect(result.current.createdTooltip).toBeNull();
    expect(JSON.parse(localStorage.getItem(ARTWORK_ONBOARDING_STORAGE_KEY) ?? '{}')).toEqual({
      'sharedLayer-created': true,
    });

    act(() => result.current.onFirstShare('board-1', 'other'));
    expect(result.current.createdTooltip).toBeNull();
  });

  it('never shows the tooltip when the flag is already stored', () => {
    localStorage.setItem(
      ARTWORK_ONBOARDING_STORAGE_KEY,
      JSON.stringify({ 'sharedLayer-created': true }),
    );
    const { result } = setup(false);

    act(() => result.current.onFirstShare('board-1', 'txt'));

    expect(result.current.createdTooltip).toBeNull();
  });
});
