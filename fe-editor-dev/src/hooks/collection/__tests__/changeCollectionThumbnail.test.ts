import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useChangeCollectionThumbnail } from '@/hooks/collection/useChangeCollectionThumbnail';

const { toastDanger, uploadFn } = vi.hoisted(() => ({
  toastDanger: vi.fn(),
  uploadFn: vi.fn(),
}));

vi.mock('@/components/system/Toast/Toast', () => ({
  default: { danger: toastDanger, success: vi.fn(), warn: vi.fn() },
}));

// The presign + PUT leg is stubbed; the collection update below still goes
// through the real client.
vi.mock('@/lib/services/upload.service', () => ({ uploadFiles: uploadFn }));

const LIBRARY_ID = 3;
const COLLECTION_ID = 7;

let requests: Array<{ method: string; path: string; body: unknown }> = [];

const collection = (thumbnailMedia: { id: number } | null) => ({
  id: COLLECTION_ID,
  name: 'Palette',
  libraryId: LIBRARY_ID,
  itemsCount: 0,
  previewItems: [],
  thumbnailMedia,
  createdAt: '',
  updatedAt: '',
});

const stubApi = (saved: { id: number } | null) => {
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
      JSON.stringify({ data: collection(saved), message: 'Success', timestamp: '' }),
      { status: 200, headers: { 'Content-Type': 'application/json' } },
    );
  });
};

function renderChangeThumbnail(silent = false) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return renderHook(() => useChangeCollectionThumbnail({ libraryId: LIBRARY_ID, silent }), {
    wrapper: ({ children }) =>
      React.createElement(QueryClientProvider, { client: queryClient }, children),
  });
}

const file = () => new File(['png'], 'thumb.png', { type: 'image/png' });

/** A picture cut from a source that already has media, so no extra upload. */
const thumbnail = (file: File) => ({
  file,
  mode: 'image' as const,
  offset: { x: 0, y: 0 },
  zoom: 1,
  sourceMediaId: 77,
});

beforeEach(() => {
  toastDanger.mockReset();
  uploadFn.mockReset().mockResolvedValue([
    {
      mediaId: 501,
      key: 'media/1/image/501.png',
      fileUrl: 'https://cdn/501.png',
      fileName: 'thumb.png',
    },
  ]);
});

afterEach(() => vi.unstubAllGlobals());

describe('useChangeCollectionThumbnail', () => {
  it('uploads the picture, then points the collection at the new media', async () => {
    stubApi({ id: 501 });
    const picked = file();
    const { result } = renderChangeThumbnail();

    await act(async () => {
      await expect(result.current.changeThumbnail(COLLECTION_ID, thumbnail(picked))).resolves.toBe(
        true,
      );
    });

    expect(uploadFn).toHaveBeenCalledWith('image', [picked], { variant: 'thumbnail' });
    expect(requests).toEqual([
      {
        method: 'PUT',
        path: `/api/libraries/${LIBRARY_ID}/collections/update/${COLLECTION_ID}`,
        body: {
          thumbnailMediaId: 501,
          thumbnailSourceMediaId: 77,
          thumbnailCrop: { zoom: 1, x: 0, y: 0 },
        },
      },
    ]);
    expect(toastDanger).not.toHaveBeenCalled();
  });

  it('reports a failure when the API answers 200 but keeps no thumbnail', async () => {
    stubApi(null);
    const { result } = renderChangeThumbnail();

    await act(async () => {
      await expect(result.current.changeThumbnail(COLLECTION_ID, thumbnail(file()))).resolves.toBe(
        false,
      );
    });

    await waitFor(() =>
      expect(toastDanger).toHaveBeenCalledWith(
        'The API does not store a collection thumbnail yet.',
      ),
    );
  });

  it('stays quiet about a picture it redrew by itself', async () => {
    stubApi(null);
    const { result } = renderChangeThumbnail(true);

    await act(async () => {
      await expect(result.current.changeThumbnail(COLLECTION_ID, thumbnail(file()))).resolves.toBe(
        false,
      );
    });

    expect(toastDanger).not.toHaveBeenCalled();
  });
});
