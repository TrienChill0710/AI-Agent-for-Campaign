import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useArtworkDocument } from '@/hooks/artwork/editor/useArtworkDocument';

const mocks = vi.hoisted(() => ({
  artwork: {
    id: 7,
    name: 'Artwork',
    updatedAt: '2026-11-27T00:00:00.000Z',
    pages: [],
    layouts: [],
  },
  hydrate: vi.fn(),
  prepare: vi.fn(),
  ensureEnabled: vi.fn(),
  pinsLoaded: false,
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock('@tanstack/react-query', () => ({
  useQuery: () => ({
    data: { data: mocks.artwork },
    error: null,
    isLoading: false,
    dataUpdatedAt: 1,
  }),
  useMutation: () => ({ isPending: false, mutate: vi.fn(), mutateAsync: vi.fn() }),
  useQueryClient: () => ({ invalidateQueries: vi.fn() }),
}));
vi.mock('@/lib/api/@tanstack/react-query.gen', () => ({
  artworkControllerFindAllInfiniteQueryKey: () => [],
  artworkControllerFindAllQueryKey: () => [],
  artworkControllerFindOneOptions: () => ({}),
  artworkControllerFindOneQueryKey: () => [],
}));
vi.mock('@/hooks/artwork/editor/artworkUserFonts', () => ({ syncArtworkUserFonts: vi.fn() }));
vi.mock('@/lib/artwork/artworkDocumentHydration', () => ({
  hydrateArtworkDocument: mocks.hydrate,
}));
vi.mock('@/lib/artwork/artworkDraftStorage', () => ({
  getDraft: () => Promise.resolve(null),
  resolveDraftKey: () => 'draft-7',
  clearDraft: vi.fn(),
  readArtworkDocument: vi.fn(),
}));
vi.mock('@/lib/artwork/runtimePlugins/prepare', () => ({
  prepareRuntimePluginsFor: mocks.prepare,
  ensureEnabledRuntimePlugins: mocks.ensureEnabled,
  runtimePluginPinsLoaded: () => mocks.pinsLoaded,
}));

beforeEach(() => {
  mocks.hydrate.mockReset();
  mocks.prepare.mockReset();
  mocks.ensureEnabled.mockReset();
  mocks.ensureEnabled.mockResolvedValue(undefined);
  mocks.pinsLoaded = false;
});

describe('useArtworkDocument with runtime plugins', () => {
  it('hydrates only after the plugin versions the artwork pins are loaded, loading meanwhile', async () => {
    let finishLoading = () => {};
    mocks.prepare.mockReturnValue(
      new Promise<void>((resolve) => {
        finishLoading = resolve;
      }),
    );
    const { result } = renderHook(() => useArtworkDocument('7'));

    await waitFor(() => expect(mocks.prepare).toHaveBeenCalledWith([mocks.artwork, undefined]));
    expect(mocks.hydrate).not.toHaveBeenCalled();
    expect(result.current.isLoading).toBe(true);

    finishLoading();
    await waitFor(() =>
      expect(mocks.hydrate).toHaveBeenCalledWith(mocks.artwork, { draft: undefined }),
    );
    expect(result.current.isLoading).toBe(false);
  });

  it('hydrates at once when every pinned version is loaded already', async () => {
    mocks.pinsLoaded = true;
    renderHook(() => useArtworkDocument('7'));
    await waitFor(() => expect(mocks.hydrate).toHaveBeenCalled());
    expect(mocks.prepare).not.toHaveBeenCalled();
  });

  it('loads the enabled plugins for a new artwork too', () => {
    renderHook(() => useArtworkDocument(undefined));
    expect(mocks.ensureEnabled).toHaveBeenCalled();
  });
});
