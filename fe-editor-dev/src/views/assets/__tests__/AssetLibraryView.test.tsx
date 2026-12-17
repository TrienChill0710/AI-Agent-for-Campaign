import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import DeleteModal from '@/components/modal/DeleteModal';
import { useModalStore } from '@/stores/modalStore';
import AssetLibraryView from '@/views/assets/AssetLibraryView';
import {
  aCollection,
  aLibrary,
  createFakeFolderTreeAsset,
} from '@/views/assets/__tests__/fakeFolderTreeAsset';

vi.mock('@/components/system/Toast/Toast', () => ({
  default: { danger: vi.fn(), success: vi.fn(), warn: vi.fn() },
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  usePathname: () => '/assets/vector/1',
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock('next/image', () => ({
  // biome-ignore lint/performance/noImgElement: a stand-in for next/image in tests
  default: ({ src, alt }: { src: string; alt: string }) => <img src={src} alt={alt} />,
}));

const collection = vi.hoisted(() => ({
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

let fake: ReturnType<typeof createFakeFolderTreeAsset>;

/** InfiniteScroll watches a sentinel; jsdom has no IntersectionObserver. */
class IdleObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}

beforeEach(() => {
  vi.stubGlobal('IntersectionObserver', IdleObserver);
  vi.clearAllMocks();
  // The delete modal is a global store; a test that leaves it open would hide the next page.
  useModalStore.setState((s) => ({ deleteModal: { ...s.deleteModal, isOpen: false } }));
  fake = createFakeFolderTreeAsset();
  fake.state.libraries = [aLibrary(1, 'Summer pack'), aLibrary(2, 'Autumn')];
});

afterEach(() => vi.unstubAllGlobals());

function renderView() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <AssetLibraryView asset={fake.asset} libraryId='1' />
      <DeleteModal />
    </QueryClientProvider>,
  );
}

const openMenu = async (name: string) =>
  userEvent.click(await screen.findByRole('button', { name: `Actions for ${name}` }));
const pick = async (label: string) =>
  userEvent.click(await screen.findByRole('menuitem', { name: label }));
const select = (name: string) =>
  userEvent.click(screen.getByRole('checkbox', { name: `Select ${name}` }));
/** The floating panel renders above the toolbar, so its confirm comes first. */
const confirmBulkMove = () =>
  userEvent.click(screen.getAllByRole('button', { name: 'Move to library' })[0]);

describe('asset library screen', () => {
  it('shows the asset and library in the breadcrumb', () => {
    renderView();

    // The category rail links to Vector too, so read the trail the page names itself with.
    const trail = screen.getByText('Summer pack').closest('ol') as HTMLElement;

    expect(within(trail).getByRole('link', { name: 'Vector' })).toHaveAttribute(
      'href',
      '/assets/vector',
    );
  });

  it('names the page after its full trail, without repeating the folder name', () => {
    renderView();

    // The trail keeps the heading from being a second exact match for "Summer pack".
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Vector › Summer pack');
    expect(screen.getAllByText('Summer pack')).toHaveLength(1);
  });

  it('shows the empty state when the library has no collection', () => {
    renderView();

    expect(screen.getByText('No collection yet')).toBeInTheDocument();
  });

  it('links each collection card to its route', () => {
    fake.state.collections = [aCollection(10, 'Leaves')];
    renderView();

    // The card forwards clicks to this link (covered in AssetCard.test).
    expect(screen.getByRole('link', { name: 'Leaves' })).toHaveAttribute(
      'href',
      '/assets/vector/1/collection/10',
    );
  });

  // Spec V6: collections have no save handler, so the entry was a dead end.
  it('offers Change thumbnail on a collection card', async () => {
    fake.state.collections = [aCollection(10, 'Leaves')];
    renderView();

    await openMenu('Leaves');

    expect(await screen.findByRole('menuitem', { name: 'Change thumbnail' })).toBeInTheDocument();
  });

  it('opens the thumbnail editor from the pencil on the card', async () => {
    fake.state.collections = [aCollection(10, 'Leaves')];
    renderView();

    await userEvent.click(screen.getByRole('button', { name: 'Edit collection thumbnail' }));

    expect(await screen.findByRole('dialog', { name: 'Change thumbnail' })).toBeInTheDocument();
  });

  it('selects instead of opening once a selection is running', async () => {
    fake.state.collections = [aCollection(10, 'Leaves'), aCollection(11, 'Twigs')];
    renderView();

    await select('Leaves');
    await userEvent.click(screen.getByText('Twigs'));

    expect(screen.getByText('2 selected')).toBeInTheDocument();
  });

  it('duplicates the selection and leaves selection mode', async () => {
    fake.state.collections = [aCollection(10, 'Leaves')];
    renderView();

    await select('Leaves');
    await userEvent.click(screen.getByRole('button', { name: 'Duplicate' }));

    await waitFor(() => expect(collection.duplicateCollection).toHaveBeenCalledWith('1', 10));
    expect(screen.queryByText('1 selected')).toBeNull();
  });

  it('deletes the selection after the confirm dialog', async () => {
    fake.state.collections = [aCollection(10, 'Leaves'), aCollection(11, 'Twigs')];
    renderView();

    await select('Leaves');
    await select('Twigs');
    await userEvent.click(screen.getByRole('button', { name: 'Delete' }));
    const dialog = await screen.findByRole('dialog');

    expect(within(dialog).getByText('Delete 2 collections?')).toBeInTheDocument();

    await userEvent.click(within(dialog).getByRole('button', { name: 'Delete' }));

    await waitFor(() => expect(collection.deleteCollection).toHaveBeenCalledTimes(2));
    expect(collection.deleteCollection).toHaveBeenCalledWith('1', 10);
    expect(collection.deleteCollection).toHaveBeenCalledWith('1', 11);
  });

  // Spec V7: the toolbar used to keep the deleted ids.
  it('clears the selection after a confirmed bulk delete', async () => {
    fake.state.collections = [aCollection(10, 'Leaves')];
    renderView();

    await select('Leaves');
    await userEvent.click(screen.getByRole('button', { name: 'Delete' }));
    const dialog = await screen.findByRole('dialog');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Delete' }));

    await waitFor(() => expect(collection.deleteCollection).toHaveBeenCalled());
    await waitFor(() => expect(screen.queryByText('1 selected')).toBeNull());
  });

  it('moves the selection to another library of the same type', async () => {
    fake.state.collections = [aCollection(10, 'Leaves')];
    renderView();

    await select('Leaves');
    await userEvent.click(screen.getByRole('button', { name: 'Move to library' }));
    await userEvent.click(await screen.findByRole('button', { name: /Autumn/ }));
    await confirmBulkMove();

    await waitFor(() =>
      expect(move.moveCollections).toHaveBeenCalledWith('1', {
        collectionIds: [10],
        targetLibraryId: 2,
      }),
    );
    await waitFor(() => expect(screen.queryByText('1 selected')).toBeNull());
  });

  it('moves one collection from its card menu', async () => {
    fake.state.collections = [aCollection(10, 'Leaves')];
    renderView();

    await openMenu('Leaves');
    await pick('Move');
    await userEvent.click(await screen.findByRole('button', { name: /Autumn/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Move to library' }));

    await waitFor(() =>
      expect(move.moveCollections).toHaveBeenCalledWith('1', {
        collectionIds: [10],
        targetLibraryId: 2,
      }),
    );
  });

  it('offers Info and Add in the toolbar, with Sync hidden for now', () => {
    renderView();

    expect(screen.queryByRole('button', { name: 'Sync' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Info' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add' })).toBeInTheDocument();
  });

  it('asks for a pick when the info panel opens with nothing chosen', async () => {
    fake.state.collections = [aCollection(10, 'Leaves')];
    renderView();

    await userEvent.click(screen.getByRole('button', { name: 'Info' }));

    expect(screen.getByText('Select a collection to see the details')).toBeInTheDocument();
  });

  it('renames a collection from the info panel and closes it', async () => {
    fake.state.collections = [aCollection(10, 'Leaves')];
    renderView();

    await openMenu('Leaves');
    await pick('View information');
    const field = await screen.findByDisplayValue('Leaves');
    await userEvent.clear(field);
    await userEvent.type(field, 'Maple{Enter}');

    await waitFor(() =>
      expect(collection.updateCollection).toHaveBeenCalledWith('1', 10, { name: 'Maple' }),
    );

    await userEvent.click(screen.getByRole('button', { name: 'Close details' }));

    // It slides out first, hidden from assistive tech, then leaves.
    const closing = screen
      .getByDisplayValue('Maple')
      .closest('.animate-panel-close') as HTMLElement;
    expect(closing).toHaveAttribute('aria-hidden', 'true');
    await waitFor(() => expect(screen.queryByDisplayValue('Maple')).toBeNull());
  });

  it('shows the item count in the info panel details, not the count label', async () => {
    fake.state.collections = [aCollection(10, 'Leaves', { countLabel: '3 vectors', itemCount: 7 })];
    renderView();

    await openMenu('Leaves');
    await pick('View information');
    const row = (await screen.findByText('Items')).parentElement as HTMLElement;

    expect(within(row).getByText('7')).toBeInTheDocument();
  });

  it('shows a dash for an empty collection, as before', async () => {
    fake.state.collections = [aCollection(10, 'Leaves', { countLabel: '0 vectors', itemCount: 0 })];
    renderView();

    await openMenu('Leaves');
    await pick('View information');
    const row = (await screen.findByText('Items')).parentElement as HTMLElement;

    expect(within(row).getByText('-')).toBeInTheDocument();
  });

  // Spec V6: the collection panel has no save handler, so its pencil was a dead end.
  it('shows the thumbnail pencil on the collection panel', async () => {
    fake.state.collections = [aCollection(10, 'Leaves')];
    renderView();

    await openMenu('Leaves');
    await pick('View information');
    await screen.findByDisplayValue('Leaves');

    expect(screen.getByRole('button', { name: 'Edit thumbnail' })).toBeInTheDocument();
  });
});
