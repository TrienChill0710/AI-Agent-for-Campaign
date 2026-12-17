import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useChangeClipartThumbnail } from '@/hooks/clipart/useChangeClipartThumbnail';
import { useClipartList } from '@/hooks/clipart/useClipartList';
import { clipartThumbnailUrl } from '@/utils/libraryAsset.util';

const { toastDanger, uploadFn } = vi.hoisted(() => ({
  toastDanger: vi.fn(),
  uploadFn: vi.fn(),
}));

vi.mock('@/components/system/Toast/Toast', () => ({
  default: { danger: toastDanger, success: vi.fn(), warn: vi.fn() },
}));

vi.mock('@/lib/services/upload.service', () => ({ uploadFiles: uploadFn }));

const LIBRARY_ID = 3;
const COLLECTION_ID = 7;
const CLIPART_ID = 90;
const ORIGINAL = 'https://cdn/arrow.png';
const NEW_THUMBNAIL = 'https://cdn/arrow-cropped.png';

const media = (id: number, fileUrl: string) => ({
  id,
  fileUrl,
  fileName: 'arrow.png',
  mimeType: 'image/png',
  fileSize: 1,
});

/** One clipart whose thumbnail the update endpoint can replace. */
function createFakeApi() {
  let thumbnailMedia: ReturnType<typeof media> | null = null;
  const listCalls: number[] = [];

  const clipart = () => ({
    id: CLIPART_ID,
    name: 'Arrow',
    assetType: 'clipart',
    collectionId: COLLECTION_ID,
    media: media(11, ORIGINAL),
    thumbnailMedia,
    createdAt: '',
    updatedAt: '',
  });

  const json = (data: unknown) =>
    new Response(JSON.stringify({ data, message: 'Success', timestamp: '' }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });

  const handle = async (request: Request) => {
    const path = new URL(request.url).pathname;

    if (path.endsWith('/cliparts/list')) {
      listCalls.push(Date.now());
      return json({
        data: [clipart()],
        pagination: { limit: 20, currentPage: 1, totalRecords: 1, totalPages: 1 },
        timestamp: '',
      });
    }

    const body = JSON.parse(await request.text());
    thumbnailMedia = media(body.thumbnailMediaId, NEW_THUMBNAIL);
    return json(clipart());
  };

  return {
    listCalls,
    fetch: (input: RequestInfo | URL, init?: RequestInit) =>
      handle(input instanceof Request ? input : new Request(input, init)),
  };
}

let api: ReturnType<typeof createFakeApi>;

beforeEach(() => {
  api = createFakeApi();
  vi.stubGlobal('fetch', api.fetch);
  toastDanger.mockReset();
  uploadFn.mockReset().mockResolvedValue([
    {
      mediaId: 777,
      key: 'media/1/image/777.png',
      fileUrl: NEW_THUMBNAIL,
      fileName: 'cropped.png',
    },
  ]);
});

afterEach(() => vi.unstubAllGlobals());

describe('after a thumbnail is saved', () => {
  it('the grid shows the new picture without reading the list again', async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const { result } = renderHook(
      () => ({
        list: useClipartList({ libraryId: LIBRARY_ID, collectionId: COLLECTION_ID }),
        change: useChangeClipartThumbnail({ libraryId: LIBRARY_ID }),
      }),
      {
        wrapper: ({ children }) =>
          React.createElement(QueryClientProvider, { client: queryClient }, children),
      },
    );

    await waitFor(() => expect(result.current.list.cliparts).toHaveLength(1));
    expect(clipartThumbnailUrl(result.current.list.cliparts[0])).toBe(ORIGINAL);
    expect(api.listCalls).toHaveLength(1);

    await act(() =>
      result.current.change.mutateAsync({
        collectionId: COLLECTION_ID,
        id: CLIPART_ID,
        value: {
          file: new File(['png'], 'cropped.png', { type: 'image/png' }),
          mode: 'color',
          offset: { x: 0, y: 0 },
          zoom: 1,
        },
      }),
    );

    await waitFor(() =>
      expect(clipartThumbnailUrl(result.current.list.cliparts[0])).toBe(NEW_THUMBNAIL),
    );
    expect(api.listCalls).toHaveLength(1);
  });
});
