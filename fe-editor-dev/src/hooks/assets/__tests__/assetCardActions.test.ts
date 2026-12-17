import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { useCollectionCardActions } from '@/hooks/assets/useCollectionCardActions';
import { useCollectionTagActions } from '@/hooks/assets/useCollectionTagActions';
import { useLibraryCardActions } from '@/hooks/assets/useLibraryCardActions';

const openDeleteModal = vi.hoisted(() => vi.fn());
const push = vi.hoisted(() => vi.fn());

vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));

const libraryHref = (id: number | string) => `/assets/vector/${id}`;

vi.mock('@/components/system/Toast/Toast', () => ({
  default: { danger: vi.fn(), success: vi.fn(), warn: vi.fn() },
}));

/** The modal is a store, so the test confirms straight away instead of clicking. */
vi.mock('@/hooks/useModal.hook', () => ({
  useDeleteModal: () => ({
    handleOpen: (options: { handleDelete: () => void }) => {
      openDeleteModal(options);
      options.handleDelete();
    },
    handleClose: vi.fn(),
    setLoading: vi.fn(),
  }),
}));

const library = vi.hoisted(() => ({
  createLibrary: vi.fn(async () => ({ id: 1, name: 'New' })),
  updateLibrary: vi.fn(async () => undefined),
  duplicateLibrary: vi.fn(async () => ({ id: 2, name: 'New (1)' })),
  deleteLibrary: vi.fn(async () => undefined),
}));
vi.mock('@/lib/services/library.service', () => library);

const collection = vi.hoisted(() => ({
  createCollection: vi.fn(async () => ({ id: 9, name: 'New' })),
  updateCollection: vi.fn(async () => undefined),
  duplicateCollection: vi.fn(async () => ({ id: 10, name: 'New (1)' })),
  deleteCollection: vi.fn(async () => undefined),
  addCollectionTags: vi.fn(async () => undefined),
}));
vi.mock('@/lib/services/collection.service', () => collection);

const wrapper = ({ children }: { children: React.ReactNode }) =>
  React.createElement(
    QueryClientProvider,
    { client: new QueryClient({ defaultOptions: { mutations: { retry: false } } }) },
    children,
  );

describe('library card actions', () => {
  it('creates with the asset type the screen belongs to and opens the new library', async () => {
    const { result } = renderHook(() => useLibraryCardActions('vector', libraryHref), { wrapper });

    result.current.create('New library');

    await waitFor(() =>
      expect(library.createLibrary).toHaveBeenCalledWith({ name: 'New library', type: 'vector' }),
    );
    await waitFor(() => expect(push).toHaveBeenCalledWith('/assets/vector/1'));
  });

  it('renames, duplicates and deletes through their endpoints', async () => {
    const { result } = renderHook(() => useLibraryCardActions('vector', libraryHref), { wrapper });

    result.current.rename(4, 'Renamed');
    result.current.duplicate(4);
    result.current.remove(4);

    await waitFor(() => expect(library.updateLibrary).toHaveBeenCalledWith(4, { name: 'Renamed' }));
    await waitFor(() => expect(library.duplicateLibrary).toHaveBeenCalledWith(4));
    await waitFor(() => expect(library.deleteLibrary).toHaveBeenCalledWith(4));
    expect(openDeleteModal).toHaveBeenCalled();
  });

  it('names the library in its delete confirm', async () => {
    const { result } = renderHook(() => useLibraryCardActions('clipart', libraryHref), { wrapper });

    result.current.remove(4, 'Summer pack');

    expect(openDeleteModal).toHaveBeenLastCalledWith(
      expect.objectContaining({ title: 'Delete this library?' }),
    );
    await waitFor(() => expect(library.deleteLibrary).toHaveBeenCalledWith(4));
  });

  it('deletes and duplicates a selection of libraries', async () => {
    const onRemoved = vi.fn();
    const { result } = renderHook(() => useLibraryCardActions('clipart', libraryHref), { wrapper });

    result.current.removeMany([6, 7], { onRemoved });

    expect(openDeleteModal).toHaveBeenLastCalledWith(
      expect.objectContaining({ title: 'Delete 2 libraries?' }),
    );
    await waitFor(() => expect(onRemoved).toHaveBeenCalled());
    expect(library.deleteLibrary).toHaveBeenCalledWith(6);
    expect(library.deleteLibrary).toHaveBeenCalledWith(7);

    const outcome = await result.current.duplicateEach([6, 7]);
    expect(library.duplicateLibrary).toHaveBeenCalledWith(6);
    expect(library.duplicateLibrary).toHaveBeenCalledWith(7);
    expect(outcome).toEqual({ created: [expect.anything(), expect.anything()], failed: 0 });
  });
});

describe('collection card actions', () => {
  it('scopes every write to its library', async () => {
    const { result } = renderHook(() => useCollectionCardActions(5), { wrapper });

    result.current.create('New collection');
    result.current.rename(9, 'Renamed');
    result.current.duplicate([9]);
    result.current.remove([9, 11]);

    await waitFor(() =>
      expect(collection.createCollection).toHaveBeenCalledWith(5, { name: 'New collection' }),
    );
    await waitFor(() =>
      expect(collection.updateCollection).toHaveBeenCalledWith(5, 9, { name: 'Renamed' }),
    );
    await waitFor(() => expect(collection.duplicateCollection).toHaveBeenCalledWith(5, 9));
    await waitFor(() => expect(collection.deleteCollection).toHaveBeenCalledTimes(2));
    expect(collection.deleteCollection).toHaveBeenCalledWith(5, 11);
  });

  it('names one collection and counts several in the delete confirm', () => {
    const { result } = renderHook(() => useCollectionCardActions(5), { wrapper });

    result.current.remove([9], { name: 'Leaves' });
    expect(openDeleteModal).toHaveBeenLastCalledWith(
      expect.objectContaining({ title: 'Delete this collection?' }),
    );

    result.current.remove([9, 11]);
    expect(openDeleteModal).toHaveBeenLastCalledWith(
      expect.objectContaining({ title: 'Delete 2 collections?' }),
    );
  });
});

describe('collection card deletes', () => {
  it('tells the caller once a confirmed delete lands', async () => {
    const onRemoved = vi.fn();
    const { result } = renderHook(() => useCollectionCardActions(5), { wrapper });

    result.current.remove([9, 11], { onRemoved });

    await waitFor(() => expect(onRemoved).toHaveBeenCalledTimes(1));
  });

  it('does not report a delete that failed', async () => {
    collection.deleteCollection.mockRejectedValueOnce(new Error('offline'));
    const onRemoved = vi.fn();
    const { result } = renderHook(() => useCollectionCardActions(5), { wrapper });

    result.current.remove([9], { onRemoved });

    await waitFor(() => expect(collection.deleteCollection).toHaveBeenCalled());
    expect(onRemoved).not.toHaveBeenCalled();
  });
});

describe('collection tag actions', () => {
  const tagged = {
    id: 9,
    tags: [
      { id: 1, name: 'summer' },
      { id: 2, name: 'sale' },
    ],
  };

  it('posts the whole set when a tag is added or picked', async () => {
    const { result } = renderHook(() => useCollectionTagActions(5), { wrapper });

    result.current(tagged).onAddTag('new-tag');
    await waitFor(() =>
      expect(collection.addCollectionTags).toHaveBeenCalledWith(5, 9, {
        tagIds: [1, 2],
        tagName: 'new-tag',
      }),
    );

    result.current(tagged).onSelectTag(3);
    await waitFor(() =>
      expect(collection.addCollectionTags).toHaveBeenCalledWith(5, 9, { tagIds: [1, 2, 3] }),
    );
  });

  it('removes a tag by posting the set without it', async () => {
    const { result } = renderHook(() => useCollectionTagActions(5), { wrapper });

    result.current(tagged).onRemoveTag(0);

    await waitFor(() =>
      expect(collection.addCollectionTags).toHaveBeenCalledWith(5, 9, { tagIds: [2] }),
    );
  });
});
