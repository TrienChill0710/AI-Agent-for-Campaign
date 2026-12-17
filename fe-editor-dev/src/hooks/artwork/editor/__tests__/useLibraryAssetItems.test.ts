import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  useCollectionChoiceList,
  useCollectionChoiceSearch,
  useLibraryCollectionItems,
} from '@/hooks/artwork/editor/useLibraryAssetItems';
import type { OffsetPagination } from '@/types/api.types';
import type { ColorRecord, VectorRecord } from '@/types/element.types';
import type { ClipartRecord, MediaRecord } from '@/types/library.types';

const colorService = vi.hoisted(() => ({ fetchColors: vi.fn(), searchColors: vi.fn() }));
const vectorService = vi.hoisted(() => ({ fetchVectors: vi.fn(), searchVectors: vi.fn() }));
const clipartService = vi.hoisted(() => ({ fetchCliparts: vi.fn(), searchCliparts: vi.fn() }));

vi.mock('@/lib/services/color.service', () => colorService);
vi.mock('@/lib/services/vector.service', () => vectorService);
vi.mock('@/lib/services/clipart.service', () => clipartService);

function media(id: number, ext: string): MediaRecord {
  return {
    id,
    fileUrl: `https://cdn.test/${id}.${ext}`,
    fileName: `${id}.${ext}`,
    mimeType: ext === 'svg' ? 'image/svg+xml' : 'image/png',
    fileSize: 10,
  };
}

function vectorRecord(id: number, colorType: VectorRecord['colorType']): VectorRecord {
  return {
    id,
    name: `vector-${id}`,
    collectionId: 3,
    numericalOrder: id,
    thumbnailMedia: media(id * 100, 'png'),
    createdAt: '',
    updatedAt: '',
    contentHash: '',
    format: 'svg',
    colorType,
    metadata: null,
    media: media(id, 'svg'),
  };
}

function clipartRecord(id: number): ClipartRecord {
  return {
    id,
    name: `clipart-${id}`,
    assetType: 'clipart',
    collectionId: 3,
    media: media(id, 'png'),
    thumbnailMedia: null,
    createdAt: '',
    updatedAt: '',
  };
}

function colorRecord(id: number, overrides: Partial<ColorRecord> = {}): ColorRecord {
  return {
    id,
    name: `color-${id}`,
    collectionId: 3,
    numericalOrder: id,
    thumbnailMedia: null,
    createdAt: '',
    updatedAt: '',
    fillType: 'solid',
    solidHex: '#112233',
    solidOpacity: 50,
    gradientType: null,
    gradientAngle: null,
    gradientStops: null,
    ...overrides,
  };
}

function pagination(currentPage: number, totalPages: number): OffsetPagination {
  return { limit: 20, currentPage, totalPages, totalRecords: totalPages * 20 };
}

function wrapperFor(queryClient: QueryClient) {
  return ({ children }: { children: ReactNode }) =>
    createElement(QueryClientProvider, { client: queryClient }, children);
}

function createClient() {
  return new QueryClient({ defaultOptions: { queries: { retry: false } } });
}

beforeEach(() => {
  for (const service of [colorService, vectorService, clipartService]) {
    for (const fn of Object.values(service)) fn.mockReset();
  }
});

describe('useCollectionChoiceList', () => {
  it('maps vector records and loads the next page', async () => {
    vectorService.fetchVectors
      .mockResolvedValueOnce({
        items: [vectorRecord(1, 'single_color'), vectorRecord(2, 'multi_color')],
        pagination: pagination(1, 2),
      })
      .mockResolvedValueOnce({
        items: [vectorRecord(3, 'single_color')],
        pagination: pagination(2, 2),
      });
    const { result } = renderHook(
      () => useCollectionChoiceList({ assetType: 'vector', libraryId: 7, collectionId: 3 }),
      { wrapper: wrapperFor(createClient()) },
    );

    expect(result.current.isLoading).toBe(true);
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(vectorService.fetchVectors).toHaveBeenCalledWith({
      libraryId: 7,
      collectionId: 3,
      page: 1,
      limit: 20,
    });
    expect(result.current.items).toEqual([
      {
        id: 1,
        name: 'vector-1',
        src: 'https://cdn.test/1.svg',
        isMonochrome: true,
      },
      {
        id: 2,
        name: 'vector-2',
        src: 'https://cdn.test/2.svg',
        isMonochrome: false,
      },
    ]);
    expect(result.current.hasNextPage).toBe(true);

    await act(async () => {
      await result.current.fetchNextPage();
    });

    expect(vectorService.fetchVectors).toHaveBeenLastCalledWith(
      expect.objectContaining({ page: 2 }),
    );
    await waitFor(() => expect(result.current.items.map((item) => item.id)).toEqual([1, 2, 3]));
    expect(result.current.hasNextPage).toBe(false);
  });

  it('maps clipart records and falls back to the main media for thumbnails', async () => {
    clipartService.fetchCliparts.mockResolvedValue({
      cliparts: [clipartRecord(4)],
      pagination: pagination(1, 1),
    });
    const { result } = renderHook(
      () => useCollectionChoiceList({ assetType: 'clipart', libraryId: 7, collectionId: 3 }),
      { wrapper: wrapperFor(createClient()) },
    );

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.items).toEqual([
      {
        id: 4,
        name: 'clipart-4',
        src: 'https://cdn.test/4.png',
      },
    ]);
  });

  it('stays idle without a library or collection', () => {
    const { result } = renderHook(
      () => useCollectionChoiceList({ assetType: 'vector', libraryId: 7, collectionId: null }),
      { wrapper: wrapperFor(createClient()) },
    );

    expect(result.current.isLoading).toBe(false);
    expect(result.current.items).toEqual([]);
    expect(vectorService.fetchVectors).not.toHaveBeenCalled();
  });
});

describe('useCollectionChoiceSearch', () => {
  it('filters gradient colours out and maps solid opacity', async () => {
    colorService.searchColors.mockResolvedValue([
      colorRecord(1, { solidOpacity: 40 }),
      colorRecord(2, { fillType: 'gradient', solidHex: null }),
      colorRecord(3, { solidOpacity: null, solidHex: '#abcdef' }),
      colorRecord(4, { solidHex: null }),
      colorRecord(5, { solidHex: 'f0c' }),
      colorRecord(6, { solidHex: 'not-a-hex' }),
    ]);
    const { result } = renderHook(
      () =>
        useCollectionChoiceSearch({
          assetType: 'color',
          libraryId: 7,
          collectionId: 3,
          text: '  red ',
        }),
      { wrapper: wrapperFor(createClient()) },
    );

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(colorService.searchColors).toHaveBeenCalledWith(7, 3, 'red');
    expect(result.current.items).toEqual([
      {
        id: 1,
        name: 'color-1',
        src: '',
        fill: { hex: '#112233', alpha: 40 },
      },
      {
        id: 3,
        name: 'color-3',
        src: '',
        fill: { hex: '#abcdef', alpha: 100 },
      },
      {
        id: 5,
        name: 'color-5',
        src: '',
        fill: { hex: '#ff00cc', alpha: 50 },
      },
    ]);
  });

  it('maps vector search results', async () => {
    vectorService.searchVectors.mockResolvedValue([vectorRecord(9, 'single_color')]);
    const { result } = renderHook(
      () =>
        useCollectionChoiceSearch({
          assetType: 'vector',
          libraryId: 7,
          collectionId: 3,
          text: 'star',
        }),
      { wrapper: wrapperFor(createClient()) },
    );

    await waitFor(() => expect(result.current.items).toHaveLength(1));
    expect(vectorService.searchVectors).toHaveBeenCalledWith(7, 3, 'star');
    expect(result.current.items[0]).toMatchObject({ id: 9, isMonochrome: true });
  });

  it('does not search with blank text', () => {
    const { result } = renderHook(
      () =>
        useCollectionChoiceSearch({
          assetType: 'clipart',
          libraryId: 7,
          collectionId: 3,
          text: '  ',
        }),
      { wrapper: wrapperFor(createClient()) },
    );

    expect(result.current.isLoading).toBe(false);
    expect(result.current.items).toEqual([]);
    expect(clipartService.searchCliparts).not.toHaveBeenCalled();
  });
});

describe('useLibraryCollectionItems', () => {
  it('returns items and loading state per collection', async () => {
    clipartService.fetchCliparts.mockImplementation(
      async ({ collectionId }: { collectionId: number }) => ({
        cliparts: [clipartRecord(collectionId * 10)],
        pagination: pagination(1, 1),
      }),
    );
    const { result } = renderHook(
      () =>
        useLibraryCollectionItems({ assetType: 'clipart', libraryId: 7, collectionIds: [1, 2] }),
      { wrapper: wrapperFor(createClient()) },
    );

    expect(result.current.isLoading).toBe(true);
    expect(result.current.byCollection.get(1)).toEqual({
      items: [],
      isLoading: true,
      isError: false,
    });

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(clipartService.fetchCliparts).toHaveBeenCalledTimes(2);
    expect(clipartService.fetchCliparts).toHaveBeenCalledWith({
      libraryId: 7,
      collectionId: 1,
      page: 1,
      limit: 20,
    });
    expect(result.current.byCollection.get(1)?.items.map((item) => item.id)).toEqual([10]);
    expect(result.current.byCollection.get(2)?.items.map((item) => item.id)).toEqual([20]);
    expect(result.current.byCollection.get(2)?.isLoading).toBe(false);
  });

  it('does not fetch without a library', () => {
    const { result } = renderHook(
      () => useLibraryCollectionItems({ assetType: 'color', libraryId: null, collectionIds: [1] }),
      { wrapper: wrapperFor(createClient()) },
    );

    expect(result.current.isLoading).toBe(false);
    expect(result.current.byCollection.get(1)).toEqual({
      items: [],
      isLoading: false,
      isError: false,
    });
    expect(colorService.fetchColors).not.toHaveBeenCalled();
  });
});
