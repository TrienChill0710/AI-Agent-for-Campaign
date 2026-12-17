import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import DeleteModal from '@/components/modal/DeleteModal';
import { useModalStore } from '@/stores/modalStore';
import AssetCollectionView from '@/views/assets/AssetCollectionView';
import {
  aCollection,
  anItem,
  createFakeFolderTreeAsset,
} from '@/views/assets/__tests__/fakeFolderTreeAsset';

vi.mock('@/components/system/Toast/Toast', () => ({
  default: { danger: vi.fn(), success: vi.fn(), warn: vi.fn() },
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  usePathname: () => '/assets/vector/1/collection/10',
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock('next/image', () => ({
  // biome-ignore lint/performance/noImgElement: a stand-in for next/image in tests
  default: ({ src, alt }: { src: string; alt: string }) => <img src={src} alt={alt} />,
}));

const move = vi.hoisted(() => ({
  moveAssets: vi.fn(
    async (
      _type: unknown,
      _libraryId: unknown,
      _collectionId: unknown,
      body: { assetIds: number[] },
    ) => body.assetIds,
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
  fake.state.collections = [aCollection(10, 'Leaves'), aCollection(11, 'Twigs')];
});

afterEach(() => vi.unstubAllGlobals());

function renderView() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <AssetCollectionView asset={fake.asset} libraryId='1' collectionId='10' />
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
const confirmDialog = async () => {
  const dialog = await screen.findByRole('dialog');
  await userEvent.click(within(dialog).getByRole('button', { name: 'Delete' }));
};

describe('asset collection screen', () => {
  it('shows the full trail in the breadcrumb', () => {
    renderView();
    const trail = screen.getByText('Leaves').closest('ol') as HTMLElement;

    expect(within(trail).getByRole('link', { name: 'Summer pack' })).toHaveAttribute(
      'href',
      '/assets/vector/1',
    );
  });

  it('shows the empty state when the collection has no item', () => {
    renderView();

    expect(screen.getByText('No vector yet')).toBeInTheDocument();
  });

  it('lists the collection items', () => {
    fake.state.items = [anItem(1, 'Oak leaf'), anItem(2, 'Maple leaf')];
    renderView();

    expect(screen.getByText('Oak leaf')).toBeInTheDocument();
    expect(screen.getByText('Maple leaf')).toBeInTheDocument();
  });

  it('opens an item in the info panel from a click on its picture', async () => {
    fake.state.items = [anItem(1, 'Oak leaf'), anItem(2, 'Maple leaf')];
    renderView();
    const picture = screen
      .getByRole('checkbox', { name: 'Select Maple leaf' })
      .closest('.aspect-square') as HTMLElement;

    await userEvent.click(picture);

    expect(await screen.findByDisplayValue('Maple leaf')).toBeInTheDocument();
  });

  it('toggles an item instead of opening it once a selection is running', async () => {
    fake.state.items = [anItem(1, 'Oak leaf'), anItem(2, 'Maple leaf')];
    renderView();
    await select('Oak leaf');
    const picture = screen
      .getByRole('checkbox', { name: 'Select Maple leaf' })
      .closest('.aspect-square') as HTMLElement;

    await userEvent.click(picture);

    expect(screen.getByRole('checkbox', { name: 'Select Maple leaf' })).toBeChecked();
    expect(screen.queryByDisplayValue('Maple leaf')).toBeNull();
  });

  it('asks before deleting one item, with the singular copy', async () => {
    fake.state.items = [anItem(1, 'Oak leaf')];
    renderView();

    await openMenu('Oak leaf');
    await pick('Delete');
    const dialog = await screen.findByRole('dialog');

    expect(within(dialog).getByText('Delete this vector?')).toBeInTheDocument();
    expect(within(dialog).getByText('Oak leaf')).toBeInTheDocument();
    expect(within(dialog).getByText(/will be permanently removed/)).toBeInTheDocument();
    expect(fake.actions.remove).not.toHaveBeenCalled();

    await confirmDialog();

    // A single delete has no selection to leave.
    expect(fake.actions.remove).toHaveBeenCalledWith([1], { name: 'Oak leaf' });
  });

  it('asks before deleting the selection, with the plural copy', async () => {
    fake.state.items = [anItem(1, 'Oak leaf'), anItem(2, 'Maple leaf')];
    renderView();

    await select('Oak leaf');
    await select('Maple leaf');
    await userEvent.click(screen.getByRole('button', { name: 'Delete' }));
    const dialog = await screen.findByRole('dialog');

    expect(within(dialog).getByText('Delete 2 vectors?')).toBeInTheDocument();

    await confirmDialog();

    expect(fake.actions.remove).toHaveBeenCalledWith([1, 2], { onRemoved: expect.any(Function) });
  });

  // Spec V7: the toolbar used to keep the deleted ids.
  it('clears the selection after a confirmed bulk delete', async () => {
    fake.state.items = [anItem(1, 'Oak leaf')];
    renderView();

    await select('Oak leaf');
    await userEvent.click(screen.getByRole('button', { name: 'Delete' }));
    await confirmDialog();

    await waitFor(() => expect(screen.queryByText('1 selected')).toBeNull());
  });

  it('duplicates the selection and leaves selection mode', async () => {
    fake.state.items = [anItem(1, 'Oak leaf')];
    renderView();

    await select('Oak leaf');
    await userEvent.click(screen.getByRole('button', { name: 'Duplicate' }));

    expect(fake.actions.duplicate).toHaveBeenCalledWith([1]);
    await waitFor(() => expect(screen.queryByText('1 selected')).toBeNull());
  });

  it('keeps the selection when the duplicate fails', async () => {
    fake.state.items = [anItem(1, 'Oak leaf')];
    vi.mocked(fake.actions.duplicate).mockRejectedValueOnce(new Error('boom'));
    renderView();

    await select('Oak leaf');
    await userEvent.click(screen.getByRole('button', { name: 'Duplicate' }));

    await waitFor(() => expect(fake.actions.duplicate).toHaveBeenCalled());
    expect(await screen.findByText('1 selected')).toBeInTheDocument();
  });

  it('offers Change thumbnail on an item card, which can save one', async () => {
    fake.state.items = [anItem(1, 'Oak leaf')];
    renderView();

    await openMenu('Oak leaf');

    expect(await screen.findByRole('menuitem', { name: 'Change thumbnail' })).toBeInTheDocument();
  });

  it('lists Replace between Change thumbnail and Delete', async () => {
    fake.state.items = [anItem(1, 'Oak leaf')];
    renderView();

    await openMenu('Oak leaf');

    const labels = (await screen.findAllByRole('menuitem')).map((item) => item.textContent);
    expect(labels.slice(-3)).toEqual(['Change thumbnail', 'Replace', 'Delete']);
  });

  it('shows the thumbnail pencil and renames from the info panel', async () => {
    fake.state.items = [anItem(1, 'Oak leaf')];
    renderView();

    await openMenu('Oak leaf');
    await pick('View information');
    const field = await screen.findByDisplayValue('Oak leaf');

    expect(screen.getByRole('button', { name: 'Edit thumbnail' })).toBeInTheDocument();

    await userEvent.clear(field);
    await userEvent.type(field, 'Birch leaf{Enter}');

    expect(fake.actions.rename).toHaveBeenCalledWith(1, 'Birch leaf');
  });

  it('moves one item to a sibling collection from its card menu', async () => {
    fake.state.items = [anItem(1, 'Oak leaf')];
    renderView();

    await openMenu('Oak leaf');
    await pick('Move');
    await userEvent.click(await screen.findByRole('button', { name: /Twigs/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Move to Collection' }));

    await waitFor(() =>
      expect(move.moveAssets).toHaveBeenCalledWith('vector', '1', '10', {
        assetIds: [1],
        targetCollectionId: 11,
      }),
    );
  });

  it('lists files while they upload', () => {
    fake.upload.uploadFiles = [{ id: 'a', name: 'leaf.svg', status: 'uploading' }];
    renderView();

    expect(screen.getByText('leaf.svg')).toBeInTheDocument();
  });
});
