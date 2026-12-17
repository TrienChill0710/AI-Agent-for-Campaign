import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import AssetItemCard from '@/components/assets/AssetItemCard';
import { signedFile } from '@/test-utils/uploadFiles';
import { useChangeClipartThumbnail } from '@/hooks/clipart/useChangeClipartThumbnail';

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

vi.mock('next/image', () => ({
  // biome-ignore lint/performance/noImgElement: a stand-in for next/image in tests
  default: ({ src, alt }: { src: string; alt: string }) => <img src={src} alt={alt} />,
}));

const LIBRARY_ID = 3;
const COLLECTION_ID = 7;
const CLIPART_ID = 90;
const THUMBNAIL = 'https://cdn/arrow-thumb.png';
const ORIGINAL = 'https://cdn/arrow.png';

let requests: Array<{ method: string; path: string; body: unknown }> = [];

beforeEach(() => {
  requests = [];
  toastDanger.mockReset();
  uploadFn.mockReset().mockResolvedValue([
    {
      mediaId: 777,
      key: 'media/1/image/777.png',
      fileUrl: 'https://cdn/777.png',
      fileName: 'arrow.png',
    },
  ]);
  URL.createObjectURL = vi.fn(() => 'blob:picked');
  URL.revokeObjectURL = vi.fn();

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
        data: { id: CLIPART_ID, name: 'Arrow' },
        message: 'Success',
        timestamp: '',
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } },
    );
  });
});

afterEach(() => vi.unstubAllGlobals());

/** The clipart collection screen's wiring: the card hands the picked file to the hook. */
function ClipartThumbnailCard({ refetch }: { refetch: () => void }) {
  const change = useChangeClipartThumbnail({ libraryId: LIBRARY_ID, onChanged: refetch });

  return (
    <AssetItemCard
      item={{
        id: CLIPART_ID,
        name: 'Arrow',
        imageUrl: THUMBNAIL,
        thumbnailUrl: THUMBNAIL,
        sourceImageUrl: ORIGINAL,
      }}
      isSavingThumbnail={change.isPending}
      onChangeThumbnail={async (value) => {
        try {
          await change.mutateAsync({ collectionId: COLLECTION_ID, id: CLIPART_ID, value });
          return true;
        } catch {
          return false;
        }
      }}
    />
  );
}

function renderCard() {
  const refetch = vi.fn();
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={queryClient}>
      <ClipartThumbnailCard refetch={refetch} />
    </QueryClientProvider>,
  );
  return { refetch };
}

const openThumbnailEditor = async () => {
  await userEvent.click(screen.getByRole('button', { name: 'Actions for Arrow' }));
  await userEvent.click(await screen.findByRole('menuitem', { name: 'Change thumbnail' }));
};

const pictures = () => Array.from(document.querySelectorAll('img')).map((image) => image.src);

describe('changing a clipart thumbnail from its card', () => {
  it('uploads the picked picture and points the clipart at it', async () => {
    const { refetch } = renderCard();
    // The card shows the picture and, on its badge, the thumbnail.
    expect(pictures()).toEqual([THUMBNAIL, THUMBNAIL]);

    await openThumbnailEditor();
    // The editor opens on the current thumbnail, not the picture it came from.
    expect(pictures()).toEqual([THUMBNAIL, THUMBNAIL, THUMBNAIL]);

    const picked = signedFile('picked.png');
    await userEvent.upload(
      document.querySelector('input[type="file"]') as HTMLInputElement,
      picked,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => expect(requests).toHaveLength(1));
    expect(uploadFn.mock.calls[0]).toEqual(['image', [picked], { variant: 'thumbnail' }]);
    // The uncropped upload is kept too, so the editor can reopen on it.
    expect(uploadFn.mock.calls[1]).toEqual(['image', [picked], { variant: 'original' }]);
    expect(requests[0]).toEqual({
      method: 'PUT',
      path: `/api/libraries/${LIBRARY_ID}/collections/${COLLECTION_ID}/cliparts/update/${CLIPART_ID}`,
      body: {
        thumbnailMediaId: 777,
        thumbnailSourceMediaId: 777,
        thumbnailCrop: { zoom: 1, x: 0, y: 0 },
      },
    });

    await waitFor(() => expect(refetch).toHaveBeenCalled());
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Save' })).toBeNull());
    expect(toastDanger).not.toHaveBeenCalled();
  });

  it('keeps the editor open and reports the error when the update fails', async () => {
    renderCard();
    vi.stubGlobal(
      'fetch',
      async () =>
        new Response(
          JSON.stringify({
            timestamp: '',
            statusCode: 400,
            error: 'Bad Request',
            message: 'thumbnailMediaId should not exist',
          }),
          { status: 400, headers: { 'Content-Type': 'application/json' } },
        ),
    );

    await openThumbnailEditor();
    await userEvent.upload(
      document.querySelector('input[type="file"]') as HTMLInputElement,
      signedFile('picked.png'),
    );
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() =>
      expect(toastDanger).toHaveBeenCalledWith('thumbnailMediaId should not exist'),
    );
    expect(screen.getByRole('button', { name: 'Save' })).toBeInTheDocument();
  });
});
