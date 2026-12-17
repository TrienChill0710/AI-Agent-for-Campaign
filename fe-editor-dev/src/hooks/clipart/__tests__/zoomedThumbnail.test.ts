import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useChangeClipartThumbnail } from '@/hooks/clipart/useChangeClipartThumbnail';
import { thumbnailToFile } from '@/utils/thumbnail.util';

const { toastDanger, uploadFn } = vi.hoisted(() => ({
  toastDanger: vi.fn(),
  uploadFn: vi.fn(),
}));

vi.mock('@/components/system/Toast/Toast', () => ({
  default: { danger: toastDanger, success: vi.fn(), warn: vi.fn() },
}));

// The presign + PUT leg is stubbed; the clipart update below still goes through
// the real client.
vi.mock('@/lib/services/upload.service', () => ({ uploadFiles: uploadFn }));

const LIBRARY_ID = 3;
const COLLECTION_ID = 7;
const CLIPART_ID = 90;
const PREVIEW_SIZE = 242;

const drawn: Array<{ left: number; top: number; width: number; height: number }> = [];
let requests: Array<{ method: string; path: string; body: unknown }> = [];

/** jsdom has no canvas and no image decoding, so both are stood in for here. */
function stubBrowserPainting() {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
    drawImage: (_image: unknown, left: number, top: number, width: number, height: number) =>
      drawn.push({ left, top, width, height }),
    fillRect: () => {},
    createLinearGradient: () => ({ addColorStop: () => {} }),
    set fillStyle(_value: string) {},
  } as unknown as CanvasRenderingContext2D);

  vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((callback) =>
    callback(new Blob(['cropped'], { type: 'image/png' })),
  );

  class StubImage {
    crossOrigin = '';
    width = 1000;
    height = 500;
    onload: (() => void) | null = null;
    onerror: (() => void) | null = null;
    set src(_value: string) {
      queueMicrotask(() => this.onload?.());
    }
  }
  vi.stubGlobal('Image', StubImage);
}

function stubApi() {
  requests = [];
  vi.stubGlobal('fetch', async (input: RequestInfo | URL, init?: RequestInit) => {
    const request = input instanceof Request ? input : new Request(input, init);
    const text = await request.text();
    requests.push({
      method: request.method,
      path: new URL(request.url).pathname,
      body: text ? JSON.parse(text) : undefined,
    });

    return new Response(
      JSON.stringify({
        data: { id: CLIPART_ID, name: 'Arrow', thumbnailMedia: { id: 777 } },
        message: 'Success',
        timestamp: '',
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } },
    );
  });
}

beforeEach(() => {
  drawn.length = 0;
  toastDanger.mockReset();
  uploadFn.mockReset();
  stubBrowserPainting();
  stubApi();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function renderChangeThumbnail() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return renderHook(() => useChangeClipartThumbnail({ libraryId: LIBRARY_ID }), {
    wrapper: ({ children }) =>
      React.createElement(QueryClientProvider, { client: queryClient }, children),
  });
}

const zoomed = {
  mode: 'image' as const,
  imageUrl: 'https://cdn/arrow.png',
  offset: { x: 20, y: -10 },
  zoom: 2,
};

describe('a zoomed thumbnail', () => {
  it('is redrawn at the thumbnail size instead of reusing the original file', async () => {
    const original = new File(['png'], 'arrow.png', { type: 'image/png' });

    const file = await thumbnailToFile(zoomed, 'Arrow', PREVIEW_SIZE, original);

    expect(file).not.toBe(original);
    expect(file.name).toBe('Arrow.png');
    expect(drawn).toHaveLength(1);
    // 1000x500 covers 512 at 1.024, doubled by the zoom, and the drag is scaled
    // from the 242px preview up to the 512px thumbnail.
    expect(drawn[0]).toEqual({
      left: (512 - 2048) / 2 + 20 * (512 / PREVIEW_SIZE),
      top: (512 - 1024) / 2 - 10 * (512 / PREVIEW_SIZE),
      width: 2048,
      height: 1024,
    });
  });

  it('crops an untouched wide picture to the square the editor showed', async () => {
    const original = new File(['png'], 'arrow.png', { type: 'image/png' });
    const untouched = { ...zoomed, offset: { x: 0, y: 0 }, zoom: 1 };

    const file = await thumbnailToFile(untouched, 'Arrow', PREVIEW_SIZE, original, {
      width: 1000,
      height: 500,
    });

    expect(file).not.toBe(original);
    expect(drawn[0]).toEqual({ left: (512 - 1024) / 2, top: 0, width: 1024, height: 512 });
  });

  it('reaches the update endpoint as a new thumbnail media', async () => {
    uploadFn.mockResolvedValue([
      {
        mediaId: 777,
        key: 'media/1/image/777.png',
        fileUrl: 'https://cdn/777.png',
        fileName: 'Arrow.png',
      },
    ]);
    const file = await thumbnailToFile(zoomed, 'Arrow', PREVIEW_SIZE);
    const { result } = renderChangeThumbnail();

    await act(() =>
      result.current.mutateAsync({
        collectionId: COLLECTION_ID,
        id: CLIPART_ID,
        value: { ...zoomed, file, sourceMediaId: 77 },
      }),
    );

    expect(uploadFn).toHaveBeenCalledWith('image', [file], { variant: 'thumbnail' });
    expect(requests).toEqual([
      {
        method: 'PUT',
        path: `/api/libraries/${LIBRARY_ID}/collections/${COLLECTION_ID}/cliparts/update/${CLIPART_ID}`,
        body: {
          thumbnailMediaId: 777,
          thumbnailSourceMediaId: 77,
          thumbnailCrop: {
            zoom: zoomed.zoom,
            x: zoomed.offset.x / PREVIEW_SIZE,
            y: zoomed.offset.y / PREVIEW_SIZE,
          },
        },
      },
    ]);
    expect(toastDanger).not.toHaveBeenCalled();
  });
});
