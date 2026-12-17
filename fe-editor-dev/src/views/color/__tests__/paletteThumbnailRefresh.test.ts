import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useModalStore } from '@/stores/modalStore';
import { usePaletteDetail } from '@/views/color/usePaletteDetail';

const { uploadFn } = vi.hoisted(() => ({ uploadFn: vi.fn() }));

vi.mock('@/components/system/Toast/Toast', () => ({
  default: { danger: vi.fn(), success: vi.fn(), warn: vi.fn() },
}));

// The presign + PUT leg is stubbed.
vi.mock('@/lib/services/upload.service', () => ({ uploadFiles: uploadFn }));

const color = vi.hoisted(() => ({
  fetchColors: vi.fn(async () => ({
    items: [{ id: 1, name: 'Red', colorCode: '#FF0000', opacity: 100 }],
    pagination: { limit: 100, currentPage: 1, totalRecords: 1, totalPages: 1 },
  })),
  searchColors: vi.fn(async () => ({ libraries: [], collections: [], items: [] })),
  createColors: vi.fn(async () => [{ id: 2 }]),
  updateColor: vi.fn(async () => undefined),
  deleteColor: vi.fn(async () => undefined),
  reorderColor: vi.fn(async () => undefined),
  fetchColor: vi.fn(),
}));
vi.mock('@/lib/services/color.service', () => color);

const collection = vi.hoisted(() => ({
  fetchCollection: vi.fn(async () => ({ id: 7, name: 'Sunset', libraryId: 3 })),
  fetchCollections: vi.fn(async () => ({
    collections: [],
    pagination: { limit: 100, currentPage: 1, totalRecords: 0, totalPages: 0 },
  })),
  updateCollection: vi.fn(async () => ({ id: 7, name: 'Sunset', thumbnailMedia: { id: 501 } })),
  createCollection: vi.fn(),
  duplicateCollection: vi.fn(),
  deleteCollection: vi.fn(),
  searchCollections: vi.fn(),
  reorderCollection: vi.fn(),
  addCollectionTags: vi.fn(),
}));
vi.mock('@/lib/services/collection.service', () => collection);

vi.mock('@/lib/services/library.service', () => ({
  fetchLibrary: vi.fn(async () => ({ id: 3, name: 'Brand' })),
  fetchLibraries: vi.fn(async () => ({ libraries: [], pagination: {} })),
}));

/** jsdom has no canvas, so the swatch FE draws is stood in for here. */
const stripes: number[] = [];
const stubPainting = () => {
  stripes.length = 0;
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
    fillRect: () => {},
    beginPath: () => {},
    roundRect: (_l: number, _t: number, width: number) => stripes.push(width),
    fill: () => {},
    createLinearGradient: () => ({ addColorStop: () => {} }),
    set fillStyle(_value: unknown) {},
  } as unknown as CanvasRenderingContext2D);
  vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((done) =>
    done(new Blob(['png'], { type: 'image/png' })),
  );
};

function renderPalette() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return renderHook(() => usePaletteDetail({ folderId: '3', paletteId: '7' }), {
    wrapper: ({ children }) =>
      React.createElement(QueryClientProvider, { client: queryClient }, children),
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  uploadFn.mockResolvedValue([
    {
      mediaId: 501,
      key: 'media/1/image/501.png',
      fileUrl: 'https://cdn/501.png',
      fileName: 'Blue.png',
    },
  ]);
  stubPainting();
});

afterEach(() => vi.restoreAllMocks());

describe('adding a colour', () => {
  it('leaves the palette thumbnail to Change thumbnail alone', async () => {
    const { result } = renderPalette();
    await waitFor(() => expect(result.current.items).toHaveLength(1));

    await act(async () => {
      await result.current.addColors('Brand', [
        { id: 'new', name: 'Blue', hex: '#0000FF', opacity: 100 },
      ]);
    });

    expect(color.createColors).toHaveBeenCalled();
    // Only the colour's own swatch is uploaded.
    expect(uploadFn).toHaveBeenCalledTimes(1);
    expect(collection.updateCollection).not.toHaveBeenCalled();
  });
});

describe('deleting a colour', () => {
  it('closes the confirm modal once the colour is gone', async () => {
    const { result } = renderPalette();
    await waitFor(() => expect(result.current.items).toHaveLength(1));

    act(() => result.current.removeColor(1));
    expect(useModalStore.getState().deleteModal.isOpen).toBe(true);

    await act(async () => {
      await useModalStore.getState().deleteModal.handleDelete?.();
    });

    expect(color.deleteColor).toHaveBeenCalled();
    expect(useModalStore.getState().deleteModal.isOpen).toBe(false);
  });

  it('keeps the modal open when the delete fails', async () => {
    color.deleteColor.mockRejectedValueOnce(new Error('offline'));
    const { result } = renderPalette();
    await waitFor(() => expect(result.current.items).toHaveLength(1));

    act(() => result.current.removeColor(1));
    await act(async () => {
      await useModalStore.getState().deleteModal.handleDelete?.();
    });

    expect(useModalStore.getState().deleteModal.isOpen).toBe(true);
  });
});
