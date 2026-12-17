import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useChangeClipartThumbnail } from '@/hooks/clipart/useChangeClipartThumbnail';

const { toastDanger, uploadFn } = vi.hoisted(() => ({
  toastDanger: vi.fn(),
  uploadFn: vi.fn(),
}));

vi.mock('@/components/system/Toast/Toast', () => ({
  default: { danger: toastDanger, success: vi.fn(), warn: vi.fn() },
}));

// The presign + PUT leg is stubbed here; the clipart update below still goes
// through the real client.
vi.mock('@/lib/services/upload.service', () => ({ uploadFiles: uploadFn }));

const LIBRARY_ID = 3;
const COLLECTION_ID = 7;
const CLIPART_ID = 90;

interface RecordedCall {
  method: string;
  path: string;
  body: unknown;
}

function createFakeApi() {
  const calls: RecordedCall[] = [];

  const handle = async (request: Request): Promise<Response> => {
    const text = await request.text();
    calls.push({
      method: request.method,
      path: new URL(request.url).pathname,
      body: text ? JSON.parse(text) : undefined,
    });

    return new Response(
      JSON.stringify({
        data: { id: CLIPART_ID, name: 'Arrow', thumbnailMedia: { id: 501 } },
        message: 'Success',
        timestamp: '',
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } },
    );
  };

  return {
    calls,
    fetch: (input: RequestInfo | URL, init?: RequestInit) =>
      handle(input instanceof Request ? input : new Request(input, init)),
  };
}

let api: ReturnType<typeof createFakeApi>;

beforeEach(() => {
  api = createFakeApi();
  vi.stubGlobal('fetch', api.fetch);
  toastDanger.mockReset();
  uploadFn.mockReset();
});

afterEach(() => vi.unstubAllGlobals());

function renderChangeThumbnail() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return renderHook(() => useChangeClipartThumbnail({ libraryId: LIBRARY_ID }), {
    wrapper: ({ children }) =>
      React.createElement(QueryClientProvider, { client: queryClient }, children),
  });
}

const file = () => new File(['png'], 'thumb.png', { type: 'image/png' });

const uploaded = (mediaId: number) => [
  {
    mediaId,
    key: `media/1/image/${mediaId}.png`,
    fileUrl: 'https://cdn/thumb.png',
    fileName: 'thumb.png',
  },
];

/** A picture cut from a source that already has media, so no extra upload. */
const thumbnail = (file: File) => ({
  file,
  mode: 'image' as const,
  offset: { x: 0, y: 0 },
  zoom: 1,
  sourceMediaId: 77,
});

describe('useChangeClipartThumbnail', () => {
  it('uploads the picture, then points the clipart at the new media', async () => {
    uploadFn.mockResolvedValue(uploaded(501));
    const picked = file();
    const { result } = renderChangeThumbnail();

    await act(() =>
      result.current.mutateAsync({
        collectionId: COLLECTION_ID,
        id: CLIPART_ID,
        value: thumbnail(picked),
      }),
    );

    expect(uploadFn).toHaveBeenCalledWith('image', [picked], { variant: 'thumbnail' });
    expect(api.calls).toEqual([
      {
        method: 'PUT',
        path: `/api/libraries/${LIBRARY_ID}/collections/${COLLECTION_ID}/cliparts/update/${CLIPART_ID}`,
        body: {
          thumbnailMediaId: 501,
          thumbnailSourceMediaId: 77,
          thumbnailCrop: { zoom: 1, x: 0, y: 0 },
        },
      },
    ]);
    expect(toastDanger).not.toHaveBeenCalled();
  });

  it('does not touch the clipart when the upload fails', async () => {
    uploadFn.mockRejectedValue({ statusCode: 400, message: 'File too large' });
    const { result } = renderChangeThumbnail();

    await act(async () => {
      await expect(
        result.current.mutateAsync({
          collectionId: COLLECTION_ID,
          id: CLIPART_ID,
          value: thumbnail(file()),
        }),
      ).rejects.toBeDefined();
    });

    expect(api.calls).toEqual([]);
    await waitFor(() => expect(toastDanger).toHaveBeenCalledWith('File too large'));
  });

  it('reports what the update endpoint says', async () => {
    uploadFn.mockResolvedValue(uploaded(501));
    vi.stubGlobal(
      'fetch',
      async () =>
        new Response(
          JSON.stringify({
            timestamp: '',
            statusCode: 404,
            error: 'Not Found',
            message: 'Clipart not found',
          }),
          { status: 404, headers: { 'Content-Type': 'application/json' } },
        ),
    );
    const { result } = renderChangeThumbnail();

    await act(async () => {
      await expect(
        result.current.mutateAsync({
          collectionId: COLLECTION_ID,
          id: 999,
          value: thumbnail(file()),
        }),
      ).rejects.toMatchObject({ statusCode: 404 });
    });

    await waitFor(() => expect(toastDanger).toHaveBeenCalledWith('Clipart not found'));
  });
});
