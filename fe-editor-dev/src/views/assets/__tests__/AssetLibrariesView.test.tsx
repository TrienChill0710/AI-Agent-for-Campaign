import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import DeleteModal from '@/components/modal/DeleteModal';
import { useModalStore } from '@/stores/modalStore';
import AssetLibrariesView from '@/views/assets/AssetLibrariesView';
import { aLibrary, createFakeFolderTreeAsset } from '@/views/assets/__tests__/fakeFolderTreeAsset';

vi.mock('@/components/system/Toast/Toast', () => ({
  default: { danger: vi.fn(), success: vi.fn(), warn: vi.fn() },
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  usePathname: () => '/assets/vector',
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock('next/image', () => ({
  // biome-ignore lint/performance/noImgElement: a stand-in for next/image in tests
  default: ({ src, alt }: { src: string; alt: string }) => <img src={src} alt={alt} />,
}));

const library = vi.hoisted(() => ({
  createLibrary: vi.fn(async () => ({ id: 3, name: 'New' })),
  updateLibrary: vi.fn(async () => undefined),
  duplicateLibrary: vi.fn(async () => ({ id: 4, name: 'Summer pack (1)' })),
  deleteLibrary: vi.fn(async () => undefined),
}));
vi.mock('@/lib/services/library.service', () => library);

let fake: ReturnType<typeof createFakeFolderTreeAsset>;

class IdleObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}

beforeEach(() => {
  vi.stubGlobal('IntersectionObserver', IdleObserver);
  window.localStorage.clear();
  vi.clearAllMocks();
  useModalStore.setState((s) => ({ deleteModal: { ...s.deleteModal, isOpen: false } }));
  fake = createFakeFolderTreeAsset();
});

afterEach(() => vi.unstubAllGlobals());

function renderView() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <AssetLibrariesView asset={fake.asset} />
      <DeleteModal />
    </QueryClientProvider>,
  );
}

const openMenu = async (name: string) =>
  userEvent.click(await screen.findByRole('button', { name: `Actions for ${name}` }));
const pick = async (label: string) =>
  userEvent.click(await screen.findByRole('menuitem', { name: label }));

describe('asset libraries screen', () => {
  it('shows neither libraries nor the empty state while loading', () => {
    fake.state.isLoading = true;
    fake.state.libraries = [aLibrary(1, 'Summer pack')];
    renderView();

    expect(screen.queryByText('Summer pack')).toBeNull();
    expect(screen.queryByText('No library yet')).toBeNull();
  });

  it('names the page with a single level-one heading', () => {
    renderView();
    const headings = screen.getAllByRole('heading', { level: 1 });

    expect(headings).toHaveLength(1);
    expect(headings[0]).toHaveTextContent('Vector');
  });

  it('announces that libraries are loading once the wait is noticeable', async () => {
    fake.state.isLoading = true;
    renderView();

    expect(screen.queryByRole('status', { name: 'Loading' })).not.toBeInTheDocument();
    expect(screen.queryByText('No library yet')).not.toBeInTheDocument();
    expect(await screen.findByRole('status', { name: 'Loading' })).toBeInTheDocument();
  });

  it('shows the empty state when there is no library', () => {
    renderView();

    expect(screen.getByText('No library yet')).toBeInTheDocument();
  });

  it('links each library card to its route', () => {
    fake.state.libraries = [aLibrary(1, 'Summer pack')];
    renderView();

    expect(screen.getByRole('link', { name: 'Summer pack' })).toHaveAttribute(
      'href',
      '/assets/vector/1',
    );
  });

  it('creates a library of the screen type from Add', async () => {
    renderView();

    await userEvent.click(screen.getByRole('button', { name: 'Add' }));
    const field = await screen.findByPlaceholderText('Enter name...');
    await userEvent.clear(field);
    await userEvent.type(field, 'Autumn{Enter}');

    await waitFor(() =>
      expect(library.createLibrary).toHaveBeenCalledWith({ name: 'Autumn', type: 'vector' }),
    );
  });

  it('renames a library from its menu', async () => {
    fake.state.libraries = [aLibrary(1, 'Summer pack')];
    renderView();

    await openMenu('Summer pack');
    await pick('Rename');
    const field = await screen.findByPlaceholderText('Enter name...');
    await userEvent.clear(field);
    await userEvent.type(field, 'Winter pack{Enter}');

    await waitFor(() =>
      expect(library.updateLibrary).toHaveBeenCalledWith(1, { name: 'Winter pack' }),
    );
  });

  it('duplicates a library from its menu', async () => {
    fake.state.libraries = [aLibrary(1, 'Summer pack')];
    renderView();

    await openMenu('Summer pack');
    await pick('Duplicate');

    await waitFor(() => expect(library.duplicateLibrary).toHaveBeenCalledWith(1));
  });

  it('deletes a library only after the confirm dialog', async () => {
    fake.state.libraries = [aLibrary(1, 'Summer pack')];
    renderView();

    await openMenu('Summer pack');
    await pick('Delete');
    const dialog = await screen.findByRole('dialog');

    expect(within(dialog).getByText('Delete this library?')).toBeInTheDocument();
    expect(within(dialog).getByText('Summer pack')).toBeInTheDocument();
    expect(library.deleteLibrary).not.toHaveBeenCalled();

    await userEvent.click(within(dialog).getByRole('button', { name: 'Delete' }));

    await waitFor(() => expect(library.deleteLibrary).toHaveBeenCalledWith(1));
  });
});
