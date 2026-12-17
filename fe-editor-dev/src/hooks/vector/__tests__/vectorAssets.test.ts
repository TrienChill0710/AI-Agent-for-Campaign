import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  useVectorCollections,
  useVectorItems,
  useVectorLibraries,
  useVectorTreeSearch,
} from '@/hooks/vector/useVectorAssets';

const LIBRARY_ID = 3;
const COLLECTION_ID = 7;

const media = (id: number, fileUrl: string) => ({
  id,
  fileUrl,
  fileName: 'file.svg',
  mimeType: 'image/svg+xml',
  fileSize: 1,
});

let calls: Array<{ path: string; query: Record<string, string> }> = [];

function stubApi() {
  calls = [];
  vi.stubGlobal('fetch', async (input: RequestInfo | URL, init?: RequestInit) => {
    const request = input instanceof Request ? input : new Request(input, init);
    const url = new URL(request.url);
    calls.push({ path: url.pathname, query: Object.fromEntries(url.searchParams) });

    const json = (data: unknown) =>
      new Response(JSON.stringify({ data, message: 'Success', timestamp: '' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    const page = (rows: unknown[]) => ({
      data: rows,
      pagination: { limit: 20, currentPage: 1, totalRecords: rows.length, totalPages: 1 },
      timestamp: '',
    });

    if (url.pathname === '/api/libraries/list') {
      return json(
        page([
          {
            id: LIBRARY_ID,
            shopId: 1,
            name: 'Icons',
            assetType: 'vector',
            collectionsCount: 2,
            itemsCount: 9,
            previewItems: [media(1, 'https://cdn/preview.svg')],
            createdAt: '',
            updatedAt: '',
          },
        ]),
      );
    }

    if (url.pathname === '/api/libraries/search') {
      return json({
        libraries: [
          {
            id: LIBRARY_ID,
            name: 'Icons',
            assetType: 'vector',
            collectionsCount: 2,
            itemsCount: 9,
            previewItems: [],
          },
        ],
        collections: [
          {
            id: COLLECTION_ID,
            name: 'Arrows',
            libraryId: LIBRARY_ID,
            assetType: 'vector',
            itemsCount: 1,
            previewItems: [],
          },
        ],
        items: [
          {
            id: 90,
            name: 'Arrow',
            assetType: 'vector',
            libraryId: LIBRARY_ID,
            libraryName: 'Icons',
            collectionId: COLLECTION_ID,
            collectionName: 'Arrows',
            media: media(11, 'https://cdn/arrow.svg'),
            thumbnailMedia: null,
          },
        ],
      });
    }

    if (url.pathname === `/api/libraries/${LIBRARY_ID}`) {
      return json({ id: LIBRARY_ID, name: 'Icons', assetType: 'vector' });
    }

    if (url.pathname === `/api/libraries/${LIBRARY_ID}/collections/list`) {
      return json(
        page([
          {
            id: COLLECTION_ID,
            name: 'Arrows',
            libraryId: LIBRARY_ID,
            itemsCount: 1,
            previewItems: [media(2, 'https://cdn/collection.svg')],
            createdAt: '',
            updatedAt: '',
          },
        ]),
      );
    }

    if (url.pathname === `/api/libraries/${LIBRARY_ID}/collections/${COLLECTION_ID}`) {
      return json({ id: COLLECTION_ID, name: 'Arrows', libraryId: LIBRARY_ID });
    }

    return json(
      page([
        {
          id: 90,
          name: 'Arrow',
          collectionId: COLLECTION_ID,
          contentHash: '',
          format: 'svg',
          colorType: 'single_color',
          metadata: null,
          numericalOrder: 1000,
          media: media(11, 'https://cdn/arrow.svg'),
          thumbnailMedia: media(12, 'https://cdn/arrow-thumb.svg'),
          createdAt: '',
          updatedAt: '',
        },
      ]),
    );
  });
}

const wrapper = ({ children }: { children: React.ReactNode }) =>
  React.createElement(
    QueryClientProvider,
    { client: new QueryClient({ defaultOptions: { queries: { retry: false } } }) },
    children,
  );

beforeEach(stubApi);
afterEach(() => vi.unstubAllGlobals());

describe('the vector pages read the API', () => {
  it('lists the vector libraries', async () => {
    const { result } = renderHook(() => useVectorLibraries(), { wrapper });

    await waitFor(() => expect(result.current.items).toHaveLength(1));
    expect(result.current.items[0]).toEqual({
      id: LIBRARY_ID,
      name: 'Icons',
      previews: ['https://cdn/preview.svg'],
    });
    expect(calls[0]).toEqual({
      path: '/api/libraries/list',
      query: { type: 'vector', page: '1', limit: '50' },
    });
  });

  it('lists the collections of a library under its own name', async () => {
    const { result } = renderHook(() => useVectorCollections(LIBRARY_ID), { wrapper });

    await waitFor(() => expect(result.current.items).toHaveLength(1));
    expect(result.current.folderName).toBe('Icons');
    expect(result.current.items[0]).toEqual({
      id: COLLECTION_ID,
      name: 'Arrows',
      countLabel: '1 vector',
      previews: ['https://cdn/collection.svg'],
    });
  });

  it('lists the vectors of a collection, preferring the thumbnail', async () => {
    const { result } = renderHook(() => useVectorItems(LIBRARY_ID, COLLECTION_ID), { wrapper });

    await waitFor(() => expect(result.current.items).toHaveLength(1));
    expect(result.current.collectionName).toBe('Arrows');
    expect(result.current.items[0]).toEqual({
      id: 90,
      name: 'Arrow',
      imageUrl: 'https://cdn/arrow-thumb.svg',
    });
  });

  it('answers a search with the whole tree in one read', async () => {
    const { result } = renderHook(() => useVectorTreeSearch('arr'), { wrapper });

    await waitFor(() => expect(result.current.items).toHaveLength(1));
    expect(calls).toEqual([
      { path: '/api/libraries/search', query: { type: 'vector', text: 'arr' } },
    ]);
    expect(result.current.folders[0]).toEqual({
      folder: { id: LIBRARY_ID, name: 'Icons', previews: [] },
      collectionCount: 2,
      itemCount: 9,
    });
    expect(result.current.collections[0].folderId).toBe(LIBRARY_ID);
    expect(result.current.items[0]).toEqual({
      item: { id: 90, name: 'Arrow', imageUrl: 'https://cdn/arrow.svg' },
      folderId: LIBRARY_ID,
      collectionId: COLLECTION_ID,
    });
  });

  it('asks for nothing until the search box has a keyword', async () => {
    const { result } = renderHook(() => useVectorTreeSearch('   '), { wrapper });

    await waitFor(() => expect(result.current.folders).toHaveLength(0));
    expect(calls).toEqual([]);
  });
});
