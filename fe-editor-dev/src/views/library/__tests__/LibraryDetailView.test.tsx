import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import DeleteModal from '@/components/modal/DeleteModal';
import { useModalStore } from '@/stores/modalStore';
import type { CollectionRecord } from '@/types/library.types';
import LibraryDetailView from '@/views/library/LibraryDetailView';

const push = vi.hoisted(() => vi.fn());

vi.mock('@/components/system/Toast/Toast', () => ({
  default: { danger: vi.fn(), success: vi.fn(), warn: vi.fn() },
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push, replace: vi.fn(), back: vi.fn() }),
  usePathname: () => '/assets/clipart/7',
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock('next/image', () => ({
  // biome-ignore lint/performance/noImgElement: a stand-in for next/image in tests
  default: ({ src, alt }: { src: string; alt: string }) => <img src={src} alt={alt} />,
}));

const STAMP = '2026-09-21T04:04:27.000Z';
const PAGE = { limit: 20, currentPage: 1, totalRecords: 2, totalPages: 1 };

const aCollection = (id: number, name: string): CollectionRecord => ({
  id,
  name,
  libraryId: 7,
  itemsCount: 3,
  previewItems: [],
  createdAt: STAMP,
  updatedAt: STAMP,
});

const library = vi.hoisted(() => ({
  fetchLibrary: vi.fn(async () => ({ id: 7, name: 'Summer pack' })),
}));
vi.mock('@/lib/services/library.service', () => library);

const collection = vi.hoisted(() => ({
  fetchCollections: vi.fn(),
  duplicateCollection: vi.fn(async () => ({ id: 98, name: 'Copy' })),
  deleteCollection: vi.fn(async () => undefined),
}));
vi.mock('@/lib/services/collection.service', () => collection);

/** Move targets come from the generated client; the rest of it stays real. */
vi.mock('@/lib/api/@tanstack/react-query.gen', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/api/@tanstack/react-query.gen')>()),
  libraryControllerFindAllOptions: () => ({
    queryKey: ['move-target-libraries'],
    queryFn: async () => ({ data: [{ id: 8, name: 'Autumn', previewItems: [] }] }),
  }),
}));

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
  collection.fetchCollections.mockImplementation(async () => ({
    collections: [aCollection(10, 'Leaves'), aCollection(11, 'Twigs')],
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
      <LibraryDetailView libraryId='7' />
      <DeleteModal />
    </QueryClientProvider>,
  );
}

const select = async (name: string) =>
  userEvent.click(await screen.findByRole('checkbox', { name: `Select ${name}` }));

describe('clipart library screen', () => {
  it('asks with the selection count before deleting, then leaves selection', async () => {
    renderView();

    await select('Leaves');
    await select('Twigs');
    await userEvent.click(screen.getByRole('button', { name: 'Delete' }));
    const dialog = await screen.findByRole('dialog');

    expect(within(dialog).getByText('Delete 2 collections?')).toBeInTheDocument();
    expect(within(dialog).getByText('2 selected collections')).toBeInTheDocument();

    await userEvent.click(within(dialog).getByRole('button', { name: 'Delete' }));

    await waitFor(() => expect(collection.deleteCollection).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(screen.queryByText('2 selected')).toBeNull());
  });

  it('duplicates the selection and leaves selection', async () => {
    renderView();

    await select('Leaves');
    await userEvent.click(screen.getByRole('button', { name: 'Duplicate' }));

    await waitFor(() => expect(collection.duplicateCollection).toHaveBeenCalledWith('7', 10));
    expect(screen.queryByText('1 selected')).toBeNull();
  });

  // Spec v1.3: the Move popover only moves; it searches its targets and creates nothing.
  it('searches libraries in the bulk move panel and offers no create button', async () => {
    renderView();

    await select('Leaves');
    await userEvent.click(screen.getByRole('button', { name: 'Move to library' }));

    expect(await screen.findByPlaceholderText('Search library...')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Add new library' })).toBeNull();
  });
});
