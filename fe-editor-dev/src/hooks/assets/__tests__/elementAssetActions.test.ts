import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { assetUploadFormats } from '@/constants/assets.constant';
import { vectorAssetHooks } from '@/hooks/assets/vectorAssetHooks';
import type { VectorRecord } from '@/types/element.types';

const createVectors = vi.hoisted(() => vi.fn(async () => []));
const createCollection = vi.hoisted(() => vi.fn(async () => ({ id: 42, name: 'Untitled' })));
const uploadImage = vi.hoisted(() =>
  vi.fn(async (_kind: string, _files: File[], _options?: { variant?: string }) => [
    {
      mediaId: 777,
      key: 'media/1/image/777.png',
      fileUrl: 'https://cdn/777.png',
      fileName: 'thumb.png',
    },
  ]),
);
const capturedUpload = vi.hoisted(() => ({
  options: undefined as Record<string, unknown> | undefined,
}));
const deleteVector = vi.hoisted(() => vi.fn(async () => undefined));
const updateVector = vi.hoisted(() => vi.fn(async () => undefined));
const fetchVectors = vi.hoisted(() => vi.fn());

vi.mock('@/components/system/Toast/Toast', () => ({
  default: { danger: vi.fn(), success: vi.fn(), warn: vi.fn() },
}));

vi.mock('@/lib/services/vector.service', () => ({
  fetchVectors,
  createVectors,
  deleteVector,
  updateVector,
}));

vi.mock('@/lib/services/collection.service', () => ({
  fetchCollection: vi.fn(async () => ({ id: 7, name: 'Collection A' })),
  createCollection,
}));

vi.mock('@/lib/services/upload.service', () => ({ uploadFiles: uploadImage }));

/** The real hook owns file inputs; the test only needs the completion callback. */
vi.mock('@/hooks/assets/useAssetUpload', () => ({
  useAssetUpload: (options: Record<string, unknown>) => {
    capturedUpload.options = options;
    return { uploadFiles: [], accept: 'image/svg+xml,.svg' };
  },
}));

const LIBRARY_ID = 3;
const COLLECTION_ID = 7;

const media = (id: number) => ({
  id,
  fileUrl: `https://cdn/${id}.svg`,
  fileName: `${id}.svg`,
  mimeType: 'image/svg+xml',
  fileSize: 1,
});

const record = (id: number, name: string): VectorRecord =>
  ({
    id,
    name,
    collectionId: COLLECTION_ID,
    media: media(id * 10),
    thumbnailMedia: null,
    numericalOrder: id,
  }) as VectorRecord;

function renderItems() {
  fetchVectors.mockResolvedValue({
    items: [record(1, 'alpha'), record(2, 'beta')],
    pagination: { limit: 100, currentPage: 1, totalRecords: 2, totalPages: 1 },
  });

  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  return renderHook(() => vectorAssetHooks.useItems(LIBRARY_ID, COLLECTION_ID), {
    wrapper: ({ children }) =>
      React.createElement(QueryClientProvider, { client: queryClient }, children),
  });
}

const uploadCall = () => uploadImage.mock.calls[0];

function renderUpload(collectionId?: number) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  return renderHook(() => vectorAssetHooks.useUpload(LIBRARY_ID, collectionId), {
    wrapper: ({ children }) =>
      React.createElement(QueryClientProvider, { client: queryClient }, children),
  });
}

const completeUpload = async () => {
  const onUploaded = capturedUpload.options?.onUploaded as (
    files: Array<{ id: number; fileName: string; originalName: string }>,
  ) => Promise<void>;
  await onUploaded([{ id: 501, fileName: '1791-abc.svg', originalName: 'Leaf art.svg' }]);
};

describe('element asset item actions', () => {
  it('maps records onto card items', async () => {
    const { result } = renderItems();

    await waitFor(() => expect(result.current.items).toHaveLength(2));
    expect(result.current.items[0]).toEqual(
      expect.objectContaining({ id: 1, name: 'alpha', imageUrl: 'https://cdn/10.svg' }),
    );
  });

  it('renames through the update endpoint', async () => {
    const { result } = renderItems();
    await waitFor(() => expect(result.current.items).toHaveLength(2));

    result.current.actions.rename(1, 'renamed');

    await waitFor(() =>
      expect(updateVector).toHaveBeenCalledWith(LIBRARY_ID, COLLECTION_ID, 1, {
        name: 'renamed',
      }),
    );
  });

  it('deletes every selected id', async () => {
    const { result } = renderItems();
    await waitFor(() => expect(result.current.items).toHaveLength(2));

    result.current.actions.remove([1, 2]);

    await waitFor(() => expect(deleteVector).toHaveBeenCalledTimes(2));
    expect(deleteVector).toHaveBeenCalledWith(LIBRARY_ID, COLLECTION_ID, 1);
    expect(deleteVector).toHaveBeenCalledWith(LIBRARY_ID, COLLECTION_ID, 2);
  });

  it('tells the caller once the delete lands', async () => {
    const onRemoved = vi.fn();
    const { result } = renderItems();
    await waitFor(() => expect(result.current.items).toHaveLength(2));

    result.current.actions.remove([1, 2], { onRemoved });

    await waitFor(() => expect(onRemoved).toHaveBeenCalledTimes(1));
  });

  it('does not report a delete that failed', async () => {
    deleteVector.mockRejectedValueOnce(new Error('offline'));
    const onRemoved = vi.fn();
    const { result } = renderItems();
    await waitFor(() => expect(result.current.items).toHaveLength(2));

    result.current.actions.remove([1], { onRemoved });

    await waitFor(() => expect(deleteVector).toHaveBeenCalled());
    expect(onRemoved).not.toHaveBeenCalled();
  });

  it('duplicates by pointing a new item at the media the original uploaded', async () => {
    const { result } = renderItems();
    await waitFor(() => expect(result.current.items).toHaveLength(2));

    result.current.actions.duplicate([1]);

    await waitFor(() =>
      expect(createVectors).toHaveBeenCalledWith(LIBRARY_ID, COLLECTION_ID, [
        { name: 'alpha (Copy)', mediaId: 10 },
      ]),
    );
  });
});

describe('element asset thumbnails and uploads', () => {
  it('uploads the crop then points the item at it', async () => {
    const { result } = renderItems();
    await waitFor(() => expect(result.current.items).toHaveLength(2));

    const file = new File(['x'], 'thumb.png', { type: 'image/png' });
    result.current.actions.changeThumbnail(1, {
      file,
      mode: 'image',
      offset: { x: 0, y: 0 },
      zoom: 1,
      sourceMediaId: 77,
    });

    await waitFor(() => expect(uploadCall()).toEqual(['image', [file], { variant: 'thumbnail' }]));
    await waitFor(() =>
      expect(updateVector).toHaveBeenCalledWith(LIBRARY_ID, COLLECTION_ID, 1, {
        thumbnailMediaId: 777,
        thumbnailSourceMediaId: 77,
        thumbnailCrop: { zoom: 1, x: 0, y: 0 },
      }),
    );
  });

  it('drops uploaded files into the collection it was opened on', async () => {
    renderUpload(COLLECTION_ID);

    await completeUpload();

    expect(createCollection).not.toHaveBeenCalled();
    expect(createVectors).toHaveBeenCalledWith(LIBRARY_ID, COLLECTION_ID, [
      { name: 'Leaf art', mediaId: 501 },
    ]);
  });

  it('creates a collection first when the upload starts a level up', async () => {
    renderUpload(undefined);

    await completeUpload();

    expect(createCollection).toHaveBeenCalledWith(LIBRARY_ID, {});
    expect(createVectors).toHaveBeenCalledWith(LIBRARY_ID, 42, [
      { name: 'Leaf art', mediaId: 501 },
    ]);
  });

  it('makes one collection per uploaded folder, named after it', async () => {
    createCollection.mockClear();
    createVectors.mockClear();
    renderUpload(undefined);
    const onUploaded = capturedUpload.options?.onUploaded as (
      files: Array<{ id: number; fileName: string; originalName: string; relativePath?: string }>,
    ) => Promise<void>;

    await onUploaded([
      { id: 1, fileName: 'a.svg', originalName: 'a.svg', relativePath: 'Leaves/a.svg' },
      { id: 2, fileName: 'b.svg', originalName: 'b.svg', relativePath: 'Flowers/b.svg' },
    ]);

    expect(createCollection).toHaveBeenCalledWith(LIBRARY_ID, { name: 'Leaves' });
    expect(createCollection).toHaveBeenCalledWith(LIBRARY_ID, { name: 'Flowers' });
    expect(createVectors).toHaveBeenCalledTimes(2);
  });
});

describe('element upload formats', () => {
  it('uploads through the vector endpoint, not the image one', () => {
    const { result } = renderUpload(COLLECTION_ID);

    expect(capturedUpload.options?.type).toBe('vector');
    expect(result.current.accept).toBe('image/svg+xml,.svg');
  });

  it('only offers SVG in the file picker', () => {
    const { result } = renderUpload(COLLECTION_ID);

    expect(result.current.accept).toBe('image/svg+xml,.svg');
    expect(assetUploadFormats.vector.extensions).toEqual(['.svg']);
    expect(assetUploadFormats.vector.invalidMessage).toBe(
      'Unsupported file format. Accepted: SVG.',
    );
  });
});

describe('collection elements', () => {
  const renderElements = (collectionId?: number) => {
    fetchVectors.mockResolvedValue({
      items: [record(1, 'alpha')],
      pagination: { limit: 20, currentPage: 1, totalRecords: 1, totalPages: 1 },
    });

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    return renderHook(() => vectorAssetHooks.useCollectionElements(LIBRARY_ID, collectionId), {
      wrapper: ({ children }) =>
        React.createElement(QueryClientProvider, { client: queryClient }, children),
    });
  };

  it('stays idle until a collection is open', async () => {
    fetchVectors.mockClear();

    const { result } = renderElements(undefined);

    expect(result.current).toEqual([]);
    expect(fetchVectors).not.toHaveBeenCalled();
  });

  it('lists the collection items once one is', async () => {
    const { result } = renderElements(COLLECTION_ID);

    await waitFor(() => expect(result.current).toHaveLength(1));
    expect(result.current[0]).toEqual({ id: 1, name: 'alpha', thumbnail: 'https://cdn/10.svg' });
  });
});
