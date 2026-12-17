/**
 * Regression: the campaign steps fetch the picked artwork and mockup once. Step 1 fetches
 * the artwork when it is picked; step 3, the page preview after Done and Edit mount the
 * hooks again and reuse those fetches (they made 4 artwork requests before).
 */
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useArtworkTextureUrl } from '@/hooks/artwork/useArtworkTextureUrl';
import { useCampaignMockupDetails } from '@/hooks/campaign/useCampaignMockupDetails';
import type { SelectionItem } from '@/types/campaign.types';

const mocks = vi.hoisted(() => ({
  fetchArtwork: vi.fn(),
  fetchMockup: vi.fn(),
}));

vi.mock('@/lib/api/@tanstack/react-query.gen', () => ({
  artworkControllerFindOneOptions: ({ path }: { path: { id: number } }) => ({
    queryKey: ['artwork', path.id],
    queryFn: mocks.fetchArtwork,
  }),
  mockupControllerFindOneOptions: ({ path }: { path: { id: number } }) => ({
    queryKey: ['mockup', path.id],
    queryFn: mocks.fetchMockup,
  }),
}));
vi.mock('@/lib/artwork/artworkTexture', () => ({
  renderArtworkTexture: vi.fn(async () => ({
    canvas: { toDataURL: () => 'data:image/png;base64,ART' },
  })),
}));

const mockup: SelectionItem = { id: '136', title: 'Mockup #1' };

function setup() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return { client, wrapper };
}

beforeEach(() => {
  mocks.fetchArtwork.mockReset();
  mocks.fetchArtwork.mockResolvedValue({ data: { id: 7, pages: [], layouts: [] } });
  mocks.fetchMockup.mockReset();
  mocks.fetchMockup.mockResolvedValue({
    data: { id: 136, printAreas: [], mockupProductImages: [] },
  });
});

describe('campaign step fetches', () => {
  it('reuses the artwork step 1 fetched for step 3, the page preview and Edit', async () => {
    const { client, wrapper } = setup();
    // Step 1 checks the picked artwork still exists.
    await client.fetchQuery({
      queryKey: ['artwork', 7],
      queryFn: mocks.fetchArtwork,
      staleTime: 0,
    });

    const step3 = renderHook(() => useArtworkTextureUrl(7), { wrapper });
    step3.unmount();
    renderHook(() => useArtworkTextureUrl(7), { wrapper }); // page preview
    renderHook(() => useArtworkTextureUrl(7), { wrapper }); // Edit → step 3

    await waitFor(() => expect(client.getQueryState(['artwork', 7])?.fetchStatus).toBe('idle'));
    expect(mocks.fetchArtwork).toHaveBeenCalledTimes(1);
  });

  it('fetches a mockup once for step 3, the page preview and Edit', async () => {
    const { client, wrapper } = setup();
    const mockups = [mockup];

    const step3 = renderHook(() => useCampaignMockupDetails(mockups), { wrapper });
    await waitFor(() => expect(step3.result.current.detailsByMockupId['136']).toBeDefined());
    step3.unmount();
    renderHook(() => useCampaignMockupDetails(mockups), { wrapper }); // page preview
    renderHook(() => useCampaignMockupDetails(mockups), { wrapper }); // Edit → step 3

    await waitFor(() => expect(client.getQueryState(['mockup', 136])?.fetchStatus).toBe('idle'));
    expect(mocks.fetchMockup).toHaveBeenCalledTimes(1);
  });
});
