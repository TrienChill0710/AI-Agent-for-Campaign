import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, renderHook, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import DeleteModal from '@/components/modal/DeleteModal';
import { useModalStore } from '@/stores/modalStore';
import type { CollectionRecord, LibraryRecord } from '@/types/library.types';
import ColorDetailView from '@/views/color/ColorDetailView';
import { useColorDetail } from '@/views/color/useColorDetail';

vi.mock('@/components/system/Toast/Toast', () => ({
  default: { danger: vi.fn(), success: vi.fn(), warn: vi.fn() },
}));

const push = vi.hoisted(() => vi.fn());

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push, replace: vi.fn(), back: vi.fn() }),
  usePathname: () => '/assets/color/1',
  useSearchParams: () => new URLSearchParams(),
}));

const STAMP = '2026-09-21T04:04:27.000Z';
const PAGE = { limit: 100, currentPage: 1, totalRecords: 2, totalPages: 1 };

const aLibrary = (id: number, name: string): LibraryRecord => ({
  id,
  shopId: 1,
  name,
  assetType: 'color',
  collectionsCount: 0,
  itemsCount: 0,
  previewItems: [],
  createdAt: STAMP,
  updatedAt: STAMP,
});

const aPalette = (id: number, name: string): CollectionRecord => ({
  id,
  name,
  libraryId: 1,
  itemsCount: 4,
  previewItems: [],
  colorCodes: ['#ff0000', '#00ff00'],
  tags: [],
  createdAt: STAMP,
  updatedAt: STAMP,
});

const data = vi.hoisted(() => ({ palettes: [] as CollectionRecord[] }));

const library = vi.hoisted(() => ({
  fetchLibrary: vi.fn(async () => ({ id: 1, name: 'Brand' })),
  fetchLibraries: vi.fn(),
}));
vi.mock('@/lib/services/library.service', () => library);

const collection = vi.hoisted(() => ({
  fetchCollections: vi.fn(),
  searchCollections: vi.fn(async () => ({ libraries: [], collections: [], items: [] })),
  createCollection: vi.fn(async () => ({ id: 99, name: 'New' })),
  updateCollection: vi.fn(async () => undefined),
  duplicateCollection: vi.fn(async () => ({ id: 98, name: 'Copy' })),
  deleteCollection: vi.fn(async () => undefined),
  addCollectionTags: vi.fn(async () => undefined),
}));
vi.mock('@/lib/services/collection.service', () => collection);

const move = vi.hoisted(() => ({
  moveCollections: vi.fn(
    async (_libraryId: unknown, body: { collectionIds: number[] }) => body.collectionIds,
  ),
}));
vi.mock('@/lib/services/assetMove.service', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/services/assetMove.service')>()),
  ...move,
}));

/** InfiniteScroll watches a sentinel; jsdom has no IntersectionObserver. */
class IdleObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}

beforeEach(() => {
  vi.stubGlobal('IntersectionObserver', IdleObserver);
  vi.clearAllMocks();
  useModalStore.setState((s) => ({ deleteModal: { ...s.deleteModal, isOpen: false } }));
  data.palettes = [aPalette(10, 'Sunset'), aPalette(11, 'Ocean')];
  collection.fetchCollections.mockImplementation(async () => ({
    collections: data.palettes,
    pagination: PAGE,
  }));
  library.fetchLibraries.mockImplementation(async () => ({
    libraries: [aLibrary(1, 'Brand'), aLibrary(2, 'Seasonal')],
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
      <ColorDetailView folderId='1' />
      <DeleteModal />
    </QueryClientProvider>,
  );
}

const openMenu = async (name: string) =>
  userEvent.click(await screen.findByRole('button', { name: `Actions for ${name}` }));
const pick = async (label: string) =>
  userEvent.click(await screen.findByRole('menuitem', { name: label }));
const select = async (name: string) =>
  userEvent.click(await screen.findByRole('checkbox', { name: `Select ${name}` }));

describe('colour library screen', () => {
  it('lists the palettes of the library', async () => {
    renderView();

    expect(await screen.findByText('Sunset')).toBeInTheDocument();
    expect(screen.getByText('Ocean')).toBeInTheDocument();
  });

  it('links each palette card to its route', async () => {
    renderView();

    // The card forwards clicks to this link (covered in AssetCard.test).
    expect(await screen.findByRole('link', { name: 'Sunset' })).toHaveAttribute(
      'href',
      '/assets/color/1/palette/10',
    );
  });

  it('opens the palette modal from Add', async () => {
    renderView();
    await screen.findByText('Sunset');

    await userEvent.click(screen.getByRole('button', { name: 'Add' }));

    expect(await screen.findByRole('dialog', { name: 'New collection' })).toBeInTheDocument();
  });

  it('stays on the collection list when a palette is saved', async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const { result } = renderHook(() => useColorDetail({ folderId: '1' }), {
      wrapper: ({ children }) => (
        <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
      ),
    });

    await act(() => result.current.savePalette('Brand', []));

    expect(collection.createCollection).toHaveBeenCalledWith('1', { name: 'Brand' });
    expect(push).not.toHaveBeenCalled();
  });

  it('deletes the selection after the confirm dialog', async () => {
    renderView();

    await select('Sunset');
    await select('Ocean');
    await userEvent.click(screen.getByRole('button', { name: 'Delete' }));
    const dialog = await screen.findByRole('dialog');

    expect(within(dialog).getByText('Delete 2 collections?')).toBeInTheDocument();

    await userEvent.click(within(dialog).getByRole('button', { name: 'Delete' }));

    await waitFor(() => expect(collection.deleteCollection).toHaveBeenCalledTimes(2));
  });

  // Spec V7: the toolbar used to keep the deleted ids.
  it('clears the selection after a confirmed bulk delete', async () => {
    renderView();

    await select('Sunset');
    await userEvent.click(screen.getByRole('button', { name: 'Delete' }));
    const dialog = await screen.findByRole('dialog');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Delete' }));

    await waitFor(() => expect(collection.deleteCollection).toHaveBeenCalled());
    await waitFor(() => expect(screen.queryByText('1 selected')).toBeNull());
  });

  it('moves the selection to another colour library', async () => {
    renderView();

    await select('Sunset');
    await userEvent.click(screen.getByRole('button', { name: 'Move to library' }));
    await userEvent.click(await screen.findByRole('button', { name: /Seasonal/ }));
    // The floating panel renders above the toolbar, so its confirm comes first.
    await userEvent.click(screen.getAllByRole('button', { name: 'Move to library' })[0]);

    await waitFor(() =>
      expect(move.moveCollections).toHaveBeenCalledWith('1', {
        collectionIds: [10],
        targetLibraryId: 2,
      }),
    );
  });

  it('leaves the info panel closed on a click on a palette preview', async () => {
    renderView();
    const preview = (await screen.findByRole('checkbox', { name: 'Select Sunset' })).closest(
      '.aspect-square',
    ) as HTMLElement;

    await userEvent.click(preview);

    expect(screen.queryByDisplayValue('Sunset')).toBeNull();
  });

  it('shows the colour count and the thumbnail pencil in the info panel', async () => {
    renderView();

    await openMenu('Sunset');
    await pick('View information');
    const row = (await screen.findByText('Items')).parentElement as HTMLElement;

    expect(within(row).getByText('4')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Edit thumbnail' })).toBeInTheDocument();
  });

  // EPIC-13 US-13P AC-2.2: the palette card carries the six actions of the spec.
  it('offers Change thumbnail on a palette card', async () => {
    renderView();

    await openMenu('Sunset');

    expect(await screen.findByRole('menuitem', { name: 'Rename' })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: 'Change thumbnail' })).toBeInTheDocument();
    expect(screen.getAllByRole('menuitem')).toHaveLength(6);
  });
});
