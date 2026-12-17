import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import React from 'react';
import { describe, expect, it, vi } from 'vitest';

const apps = [
  { id: 1, name: 'Upsell', logoUrl: null, description: null, isFiora: false },
  { id: 2, name: 'Fiora', logoUrl: null, description: null, isFiora: true },
];

vi.mock('@/lib/api/@tanstack/react-query.gen', () => ({
  platformAppLaunchControllerFindLaunchableOptions: () => ({
    queryKey: ['platform-apps'],
    queryFn: async () => ({ data: apps }),
  }),
}));

const { usePlatformApps } = await import('@/hooks/usePlatformApps');

describe('usePlatformApps', () => {
  it('leaves Fiora out of the sidebar apps (spec P05: link and open it from Setting → Integration)', async () => {
    const queryClient = new QueryClient();
    const { result } = renderHook(() => usePlatformApps(), {
      wrapper: ({ children }) =>
        React.createElement(QueryClientProvider, { client: queryClient }, children),
    });

    await waitFor(() => expect(result.current).toHaveLength(1));
    expect(result.current[0].name).toBe('Upsell');
  });
});
