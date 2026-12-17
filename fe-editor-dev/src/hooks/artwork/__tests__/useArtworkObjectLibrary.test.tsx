import { QueryCache, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type React from 'react';
import { useState } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ArtworkObjectFolder, ArtworkObjectItem } from '@/stores/artwork/objectStore';

const mocks = vi.hoisted(() => ({
  fetchObjectsPage: vi.fn(),
  fetchRootPage: vi.fn(),
  fetchInFolderPage: vi.fn(),
  fetchAllFolders: vi.fn(),
  toastDanger: vi.fn(),
  toastWarn: vi.fn(),
}));

vi.mock('@/lib/artwork/artworkObjectLibraryApi', () => ({
  fetchArtworkObjectsPage: mocks.fetchObjectsPage,
  fetchAllArtworkObjectFolders: mocks.fetchAllFolders,
}));
vi.mock('@/lib/artwork/artworkObjectFolderBrowseApi', () => ({
  fetchArtworkObjectRootPage: mocks.fetchRootPage,
  fetchArtworkObjectsInFolderPage: mocks.fetchInFolderPage,
}));
vi.mock('@/components/system/Toast/Toast', () => ({
  default: { danger: mocks.toastDanger, success: vi.fn(), warn: mocks.toastWarn },
}));

import { OBJECT_TOAST } from '@/constants/artworkObject.constants';
import {
  useArtworkObjectFolderOptions,
  useArtworkObjectPanelLibrary,
  useInvalidateArtworkObjects,
} from '@/hooks/artwork/useArtworkObjectLibrary';
import { useManageObjectLibrary } from '@/hooks/artwork/useManageObjectLibrary';
import { toastQueryMetaError } from '@/utils/query-meta-error-toast.util';

const object = (id: number) =>
  ({ id: `object-${id}`, serverId: id, kind: 'object' }) as ArtworkObjectItem;
const folder = (id: number) =>
  ({
    id: `folder-${id}`,
    serverId: id,
    kind: 'folder',
    name: `Folder ${id}`,
  }) as ArtworkObjectFolder;
const notFound = () => Object.assign(new Error('not found'), { statusCode: 404 });
const ids = (entries: { id: string }[]) => entries.map((entry) => entry.id);

/** Same query-cache error handling as `RootProvider`, so `meta.errorMessage` toasts. */
function Wrapper({ children }: { children: React.ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: { queries: { retry: false } },
        queryCache: new QueryCache({ onError: (_error, query) => toastQueryMetaError(query) }),
      }),
  );
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

beforeEach(() => {
  for (const fn of Object.values(mocks)) fn.mockReset();
});

describe('useArtworkObjectPanelLibrary', () => {
  it('browses the root (folders + loose objects) when nothing is searched', async () => {
    mocks.fetchRootPage.mockResolvedValueOnce({
      items: [folder(1), object(2)],
      nextPage: undefined,
    });

    const { result } = renderHook(() => useArtworkObjectPanelLibrary(''), { wrapper: Wrapper });

    await waitFor(() => expect(ids(result.current.entries)).toEqual(['folder-1', 'object-2']));
    expect(mocks.fetchRootPage).toHaveBeenCalledWith({ page: 1 });
    expect(mocks.fetchObjectsPage).not.toHaveBeenCalled();
  });

  it('searches every object at the root and appends the next page on demand', async () => {
    mocks.fetchObjectsPage
      .mockResolvedValueOnce({ items: [object(1)], nextPage: 2 })
      .mockResolvedValueOnce({ items: [object(2)], nextPage: undefined });

    const { result } = renderHook(() => useArtworkObjectPanelLibrary('logo'), { wrapper: Wrapper });

    await waitFor(() => expect(result.current.entries).toHaveLength(1));
    expect(mocks.fetchObjectsPage).toHaveBeenCalledWith({ page: 1, search: 'logo' });
    expect(result.current.hasNextPage).toBe(true);

    act(() => result.current.fetchNextPage());

    await waitFor(() => expect(ids(result.current.entries)).toEqual(['object-1', 'object-2']));
    expect(mocks.fetchObjectsPage).toHaveBeenLastCalledWith({ page: 2, search: 'logo' });
    expect(result.current.hasNextPage).toBe(false);
    expect(mocks.fetchRootPage).not.toHaveBeenCalled();
  });

  it('lists only the open folder, with the search scoped to it', async () => {
    mocks.fetchInFolderPage.mockResolvedValueOnce({ items: [object(3)], nextPage: undefined });

    const { result } = renderHook(() => useArtworkObjectPanelLibrary('cat', folder(7)), {
      wrapper: Wrapper,
    });

    await waitFor(() => expect(ids(result.current.entries)).toEqual(['object-3']));
    expect(mocks.fetchInFolderPage).toHaveBeenCalledWith(7, { page: 1, search: 'cat' });
    expect(mocks.fetchRootPage).not.toHaveBeenCalled();
    expect(mocks.fetchObjectsPage).not.toHaveBeenCalled();
  });

  it('reports a failed first load as an error and toasts once for all consumers', async () => {
    mocks.fetchRootPage.mockRejectedValue(new Error('network'));

    // Two mounted consumers of the same query must not toast twice.
    const { result } = renderHook(
      () => ({ a: useArtworkObjectPanelLibrary(''), b: useArtworkObjectPanelLibrary('') }),
      { wrapper: Wrapper },
    );

    await waitFor(() => expect(result.current.a.isError).toBe(true));
    expect(result.current.a.isLoading).toBe(false);
    expect(result.current.b.isError).toBe(true);
    expect(mocks.toastDanger).toHaveBeenCalledTimes(1);
    expect(mocks.toastDanger).toHaveBeenCalledWith(OBJECT_TOAST.loadFailed);
  });

  it('says the folder is gone and goes back to the root when it 404s', async () => {
    mocks.fetchInFolderPage.mockRejectedValue(notFound());
    const onFolderMissing = vi.fn();

    renderHook(() => useArtworkObjectPanelLibrary('', folder(7), onFolderMissing), {
      wrapper: Wrapper,
    });

    await waitFor(() => expect(onFolderMissing).toHaveBeenCalledTimes(1));
    expect(mocks.toastWarn).toHaveBeenCalledWith(OBJECT_TOAST.folderMissing);
    expect(mocks.toastDanger).not.toHaveBeenCalled();
  });

  it('toasts a generic load failure for other folder errors and stays in the folder', async () => {
    mocks.fetchInFolderPage.mockRejectedValue(new Error('network'));
    const onFolderMissing = vi.fn();

    const { result } = renderHook(
      () => useArtworkObjectPanelLibrary('', folder(7), onFolderMissing),
      { wrapper: Wrapper },
    );

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(mocks.toastDanger).toHaveBeenCalledTimes(1);
    expect(mocks.toastDanger).toHaveBeenCalledWith(OBJECT_TOAST.loadFailed);
    expect(onFolderMissing).not.toHaveBeenCalled();
  });
});

describe('useManageObjectLibrary', () => {
  const filters = { search: '', sortBy: 'alphabetical_asc' as const };

  it('pages through the root with the search, sort and type filter', async () => {
    mocks.fetchRootPage
      .mockResolvedValueOnce({ items: [folder(1), object(2)], nextPage: 2 })
      .mockResolvedValueOnce({ items: [object(3)], nextPage: undefined });

    const { result } = renderHook(
      () => useManageObjectLibrary({ ...filters, typeFilter: 'all', folder: null }),
      { wrapper: Wrapper },
    );

    await waitFor(() => expect(ids(result.current.entries)).toEqual(['folder-1', 'object-2']));
    expect(mocks.fetchRootPage).toHaveBeenCalledWith({ page: 1, ...filters, typeFilter: 'all' });

    act(() => result.current.fetchNextPage());
    await waitFor(() =>
      expect(ids(result.current.entries)).toEqual(['folder-1', 'object-2', 'object-3']),
    );
    expect(mocks.fetchRootPage).toHaveBeenLastCalledWith({
      page: 2,
      ...filters,
      typeFilter: 'all',
    });
    expect(result.current.hasNextPage).toBe(false);
  });

  it("lists the open folder's objects and ignores the type filter there", async () => {
    mocks.fetchInFolderPage.mockResolvedValueOnce({ items: [object(4)], nextPage: undefined });

    const { result } = renderHook(
      () => useManageObjectLibrary({ ...filters, typeFilter: 'folder', folder: folder(9) }),
      { wrapper: Wrapper },
    );

    await waitFor(() => expect(ids(result.current.entries)).toEqual(['object-4']));
    expect(mocks.fetchInFolderPage).toHaveBeenCalledWith(9, { page: 1, ...filters });
    expect(mocks.fetchRootPage).not.toHaveBeenCalled();
  });

  it('does not show the root cards while a folder loads', async () => {
    mocks.fetchRootPage.mockResolvedValue({ items: [folder(1)], nextPage: undefined });
    let resolveFolder: (value: unknown) => void = () => {};
    mocks.fetchInFolderPage.mockReturnValue(
      new Promise((resolve) => {
        resolveFolder = resolve;
      }),
    );

    const { result, rerender } = renderHook(
      ({ open }) => useManageObjectLibrary({ ...filters, typeFilter: 'all', folder: open }),
      { wrapper: Wrapper, initialProps: { open: null as ArtworkObjectFolder | null } },
    );
    await waitFor(() => expect(result.current.entries).toHaveLength(1));

    rerender({ open: folder(1) });
    await waitFor(() => expect(result.current.isLoading).toBe(true));
    expect(result.current.entries).toEqual([]);

    act(() => resolveFolder({ items: [object(5)], nextPage: undefined }));
    await waitFor(() => expect(ids(result.current.entries)).toEqual(['object-5']));
  });

  it('keeps loading past a root page left empty by the client-side folder filter', async () => {
    mocks.fetchRootPage
      .mockResolvedValueOnce({ items: [], nextPage: 2 })
      .mockResolvedValueOnce({ items: [object(6)], nextPage: undefined });

    const { result } = renderHook(
      () => useManageObjectLibrary({ ...filters, typeFilter: 'object', folder: null }),
      { wrapper: Wrapper },
    );

    await waitFor(() => expect(ids(result.current.entries)).toEqual(['object-6']));
    expect(mocks.fetchRootPage).toHaveBeenCalledTimes(2);
    expect(result.current.isLoading).toBe(false);
  });

  it('goes back to the root when the open folder 404s', async () => {
    mocks.fetchInFolderPage.mockRejectedValue(notFound());
    const onFolderMissing = vi.fn();

    renderHook(
      () =>
        useManageObjectLibrary({
          ...filters,
          typeFilter: 'all',
          folder: folder(9),
          onFolderMissing,
        }),
      { wrapper: Wrapper },
    );

    await waitFor(() => expect(onFolderMissing).toHaveBeenCalledTimes(1));
    expect(mocks.toastWarn).toHaveBeenCalledWith(OBJECT_TOAST.folderMissing);
  });
});

describe('useArtworkObjectFolderOptions', () => {
  it('fetches every folder only while enabled', async () => {
    mocks.fetchAllFolders.mockResolvedValue([folder(1)]);

    const { result, rerender } = renderHook(
      ({ enabled }) => useArtworkObjectFolderOptions(enabled),
      { wrapper: Wrapper, initialProps: { enabled: false } },
    );
    expect(mocks.fetchAllFolders).not.toHaveBeenCalled();

    rerender({ enabled: true });

    await waitFor(() => expect(result.current).toHaveLength(1));
  });
});

describe('useInvalidateArtworkObjects', () => {
  it('refetches only the lists in the given scopes', async () => {
    mocks.fetchObjectsPage.mockResolvedValue({ items: [object(1)], nextPage: undefined });
    mocks.fetchRootPage.mockResolvedValue({ items: [], nextPage: undefined });

    const { result } = renderHook(
      () => ({
        panel: useArtworkObjectPanelLibrary('logo'),
        manage: useManageObjectLibrary({
          search: '',
          sortBy: 'none',
          typeFilter: 'folder',
          folder: null,
        }),
        invalidate: useInvalidateArtworkObjects(),
      }),
      { wrapper: Wrapper },
    );
    await waitFor(() => expect(result.current.panel.entries).toHaveLength(1));
    await waitFor(() => expect(result.current.manage.isLoading).toBe(false));
    const panelFetches = mocks.fetchObjectsPage.mock.calls.length;

    await act(() => result.current.invalidate(['manage']));

    expect(mocks.fetchRootPage).toHaveBeenCalledTimes(2);
    expect(mocks.fetchObjectsPage).toHaveBeenCalledTimes(panelFetches);
  });
});
