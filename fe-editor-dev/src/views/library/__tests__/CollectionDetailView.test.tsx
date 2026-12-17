import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import DeleteModal from '@/components/modal/DeleteModal';
import { useModalStore } from '@/stores/modalStore';
import type { ClipartRecord, CollectionRecord } from '@/types/library.types';
import CollectionDetailView from '@/views/library/CollectionDetailView';

const push = vi.hoisted(() => vi.fn());

vi.mock('@/components/system/Toast/Toast', () => ({
  default: { danger: vi.fn(), success: vi.fn(), warn: vi.fn() },
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push, replace: vi.fn(), back: vi.fn() }),
  usePathname: () => '/assets/clipart/7/collection/10',
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock('next/image', () => ({
  // biome-ignore lint/performance/noImgElement: a stand-in for next/image in tests
  default: ({ src, alt }: { src: string; alt: string }) => <img src={src} alt={alt} />,
}));

const STAMP = '2026-09-21T04:04:27.000Z';
const PAGE = { limit: 20, currentPage: 1, totalRecords: 2, totalPages: 1 };
const media = (id: number) => ({
  id,
  fileUrl: `https://cdn/${id}.png`,
  fileName: `${id}.png`,
  mimeType: 'image/png',
  fileSize: 1,
});

const aClipart = (id: number, name: string): ClipartRecord => ({
  id,
  name,
  assetType: 'clipart',
  collectionId: 10,
  media: media(id),
  thumbnailMedia: null,
  createdAt: STAMP,
  updatedAt: STAMP,
});

const aCollection = (id: number, name: string): CollectionRecord => ({
  id,
  name,
  libraryId: 7,
  itemsCount: 2,
  previewItems: [],
  createdAt: STAMP,
  updatedAt: STAMP,
});

const collection = vi.hoisted(() => ({
  fetchCollection: vi.fn(),
  fetchCollections: vi.fn(),
}));
vi.mock('@/lib/services/collection.service', () => collection);

const clipart = vi.hoisted(() => ({
  fetchCliparts: vi.fn(),
  searchCliparts: vi.fn(async () => []),
  deleteClipart: vi.fn(async () => undefined),
  createCliparts: vi.fn(async () => [{ id: 3, name: 'Oak (Copy)' }]),
}));
vi.mock('@/lib/services/clipart.service', () => clipart);

const library = vi.hoisted(() => ({
  fetchLibrary: vi.fn(async () => ({ id: 7, name: 'Summer pack' })),
}));
vi.mock('@/lib/services/library.service', () => library);

/** InfiniteScroll watches a sentinel; jsdom has no IntersectionObserver. */
class IdleObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal('IntersectionObserver', IdleObserver);
  useModalStore.setState((s) => ({ deleteModal: { ...s.deleteModal, isOpen: false } }));
  collection.fetchCollection.mockImplementation(async () => aCollection(10, 'Leaves'));
  collection.fetchCollections.mockImplementation(async () => ({
    collections: [aCollection(10, 'Leaves'), aCollection(11, 'Twigs')],
    pagination: PAGE,
  }));
  clipart.fetchCliparts.mockImplementation(async () => ({
    cliparts: [aClipart(1, 'Oak'), aClipart(2, 'Maple')],
    pagination: PAGE,
  }));
});

afterEach(() => vi.unstubAllGlobals());

function renderView() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <CollectionDetailView libraryId='7' collectionId='10' />
      <DeleteModal />
    </QueryClientProvider>,
  );
}

const select = async (name: string) =>
  userEvent.click(await screen.findByRole('checkbox', { name: `Select ${name}` }));

describe('clipart collection screen', () => {
  it('asks with the selection count before deleting, then leaves selection', async () => {
    renderView();

    await select('Oak');
    await select('Maple');
    await userEvent.click(screen.getByRole('button', { name: 'Delete' }));
    const dialog = await screen.findByRole('dialog');

    expect(within(dialog).getByText('Delete 2 cliparts?')).toBeInTheDocument();
    expect(within(dialog).getByText('2 selected cliparts')).toBeInTheDocument();

    await userEvent.click(within(dialog).getByRole('button', { name: 'Delete' }));

    await waitFor(() => expect(clipart.deleteClipart).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(screen.queryByText('2 selected')).toBeNull());
  });

  it('names the library in the breadcrumb', async () => {
    renderView();

    expect(await screen.findByRole('link', { name: 'Summer pack' })).toHaveAttribute(
      'href',
      '/assets/clipart/7',
    );
  });

  // US-13I §3: a copy is a new clipart on the same media, named "(Copy)", with no toast.
  it('duplicates the selection through the API and leaves selection', async () => {
    renderView();

    await select('Oak');
    await userEvent.click(screen.getByRole('button', { name: 'Duplicate' }));

    await waitFor(() =>
      expect(clipart.createCliparts).toHaveBeenCalledWith('7', '10', [
        { name: 'Oak (Copy)', mediaId: 1 },
      ]),
    );
    expect(screen.queryByText('1 selected')).toBeNull();
  });

  // Spec US-13I: cliparts move between collections, and the popover creates nothing.
  it('searches collections in the bulk move panel and offers no create button', async () => {
    renderView();

    await select('Oak');
    await userEvent.click(screen.getByRole('button', { name: 'Move to Collection' }));

    expect(await screen.findByPlaceholderText('Search collection...')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Add new library' })).toBeNull();
  });
});
