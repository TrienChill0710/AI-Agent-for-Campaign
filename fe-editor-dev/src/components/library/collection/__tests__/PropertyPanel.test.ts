import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import PropertyPanel from '@/components/library/collection/PropertyPanel';
import { useClipartStore } from '@/stores/clipartStore';

const { collectionQueryFn, clipartQueryFn } = vi.hoisted(() => ({
  collectionQueryFn: vi.fn(),
  clipartQueryFn: vi.fn(),
}));

vi.mock('@/lib/services/clipart.service', () => ({
  fetchClipart: clipartQueryFn,
  updateClipart: vi.fn(),
  deleteClipart: vi.fn(),
}));

// Collections go through the service layer too, so the cross-library guard has
// to be asserted there rather than on the generated client.
vi.mock('@/lib/services/collection.service', () => ({
  fetchCollection: collectionQueryFn,
  updateCollection: vi.fn(),
  deleteCollection: vi.fn(),
  addCollectionTags: vi.fn(),
}));

vi.mock('@/lib/api/@tanstack/react-query.gen', () => {
  const makeKey = (name: string, options?: unknown) => [name, options];
  const makeOptions = (name: string, fn: ReturnType<typeof vi.fn>) => (options?: unknown) => ({
    queryKey: makeKey(name, options),
    queryFn: fn,
  });
  return {
    clipartControllerFindOneOptions: makeOptions('clipartControllerFindOne', clipartQueryFn),
    collectionControllerFindOneQueryKey: makeKey,
    clipartControllerFindOneQueryKey: makeKey,
    libraryControllerFindOneQueryKey: makeKey,
    collectionControllerFindAllQueryKey: makeKey,
    collectionControllerUpdateMutation: () => ({ mutationFn: vi.fn() }),
    clipartControllerUpdateMutation: () => ({ mutationFn: vi.fn() }),
    collectionControllerRemoveMutation: () => ({ mutationFn: vi.fn() }),
    clipartControllerRemoveMutation: () => ({ mutationFn: vi.fn() }),
    collectionControllerAddTagsMutation: () => ({ mutationFn: vi.fn() }),
    uploadControllerUploadImageMutation: () => ({ mutationFn: vi.fn() }),
  };
});

const collectionResponse = {
  id: 10,
  name: 'Collection A',
  numericalOrder: 1,
  libraryId: 7,
  itemsCount: 2,
  previewItems: [],
  cliparts: [],
  tags: [],
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

function renderPanel(libraryId: number) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    React.createElement(
      QueryClientProvider,
      { client: queryClient },
      React.createElement(PropertyPanel, { libraryId, emptyMessage: 'Nothing selected' }),
    ),
  );
}

beforeEach(() => {
  collectionQueryFn.mockReset();
  clipartQueryFn.mockReset();
  useClipartStore.setState({
    selection: { type: null, id: null, collectionId: null, libraryId: null },
  });
});

describe('PropertyPanel selection scoping', () => {
  it('does not fire queries for a selection made on another library', async () => {
    useClipartStore.setState({
      selection: { type: 'collection', id: 10, collectionId: null, libraryId: 5 },
    });

    renderPanel(7);

    expect(await screen.findByText('Nothing selected')).toBeInTheDocument();
    expect(collectionQueryFn).not.toHaveBeenCalled();
    expect(clipartQueryFn).not.toHaveBeenCalled();

    // The stale cross-library selection is cleaned up from the store.
    await waitFor(() => {
      expect(useClipartStore.getState().selection.type).toBeNull();
    });
  });

  it('does not fire clipart queries for a clipart selected on another library', async () => {
    useClipartStore.setState({
      selection: { type: 'clipart', id: 99, collectionId: 10, libraryId: 5 },
    });

    renderPanel(7);

    expect(await screen.findByText('Nothing selected')).toBeInTheDocument();
    expect(clipartQueryFn).not.toHaveBeenCalled();
    expect(collectionQueryFn).not.toHaveBeenCalled();
  });

  it('fires the collection query for a selection on the current library', async () => {
    collectionQueryFn.mockResolvedValue(collectionResponse);
    useClipartStore.setState({
      selection: { type: 'collection', id: 10, collectionId: null, libraryId: 7 },
    });

    renderPanel(7);

    expect(await screen.findByDisplayValue('Collection A')).toBeInTheDocument();
    expect(collectionQueryFn).toHaveBeenCalledTimes(1);
    expect(clipartQueryFn).not.toHaveBeenCalled();
  });
});
