import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useSidebarStore } from '@/stores/sidebarStore';
import ArtworkView from '@/views/artwork/ArtworkView';
import {
  type ArtworkApiMocks,
  aFolder,
  aProject,
  listPage,
  resetArtworkApi,
} from './fakeArtworkApi';

const artworkApi: ArtworkApiMocks = vi.hoisted(() => ({
  findAll: vi.fn(),
  findAllInFolder: vi.fn(),
  update: vi.fn(),
  updateFolder: vi.fn(),
  createFolder: vi.fn(),
  moveToFolder: vi.fn(),
  removeFromFolder: vi.fn(),
  duplicate: vi.fn(),
  duplicateMany: vi.fn(),
  removeFolders: vi.fn(),
  removeMany: vi.fn(),
}));

vi.mock('@/lib/api/sdk.gen', () => ({
  ArtWork: {
    artworkControllerFindAll: (...args: unknown[]) => artworkApi.findAll(...args),
    artworkControllerFindAllInFolder: (...args: unknown[]) => artworkApi.findAllInFolder(...args),
    artworkControllerUpdate: (...args: unknown[]) => artworkApi.update(...args),
    artworkControllerUpdateFolder: (...args: unknown[]) => artworkApi.updateFolder(...args),
    artworkControllerCreateFolder: (...args: unknown[]) => artworkApi.createFolder(...args),
    artworkControllerMoveToFolder: (...args: unknown[]) => artworkApi.moveToFolder(...args),
    artworkControllerRemoveFromFolder: (...args: unknown[]) => artworkApi.removeFromFolder(...args),
    artworkControllerDuplicate: (...args: unknown[]) => artworkApi.duplicate(...args),
    artworkControllerDuplicateMany: (...args: unknown[]) => artworkApi.duplicateMany(...args),
    artworkControllerRemoveFolders: (...args: unknown[]) => artworkApi.removeFolders(...args),
    artworkControllerRemoveMany: (...args: unknown[]) => artworkApi.removeMany(...args),
  },
}));

const pushMock = vi.fn();
const replaceMock = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: pushMock, replace: replaceMock, back: vi.fn() }),
  usePathname: () => '/artwork',
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock('next/image', () => ({
  // biome-ignore lint/performance/noImgElement: a stand-in for next/image in tests
  default: ({ src, alt }: { src: string; alt: string }) => <img src={src} alt={alt} />,
}));

vi.mock('@/components/system/Toast/Toast', () => ({
  default: { success: vi.fn(), danger: vi.fn(), warn: vi.fn() },
}));

// Out of scope for this refactor (see the spec): stub these so their dialogs
// mount harmlessly (isOpen defaults to false) without pulling in their own
// mutations/queries.
vi.mock('@/hooks/artwork/listing/useImportPsd', () => ({
  useImportPsd: () => ({
    hiddenInputRef: { current: null },
    isDragging: false,
    isUploading: false,
    isImporting: false,
    selectedFileName: null,
    parsedPsd: null,
    searchText: '',
    filteredLayers: [],
    selectedLayerIds: [],
    layerTargetTypes: {},
    selectedLayerCount: 0,
    hasUnresolvedTargetType: false,
    areAllVisibleLayersSelected: false,
    isSomeVisibleLayerSelected: false,
    handleBrowse: vi.fn(),
    handleFileChange: vi.fn(),
    handleDragOver: vi.fn(),
    handleDragLeave: vi.fn(),
    handleDrop: vi.fn(),
    handleSearchTextChange: vi.fn(),
    handleLayerSelectionChange: vi.fn(),
    handleSelectAllVisibleLayers: vi.fn(),
    handleLayerTargetTypeChange: vi.fn(),
    handleImportLayers: vi.fn(),
    reset: vi.fn(),
  }),
}));

vi.mock('@/hooks/artwork/listing/useImportCanva', () => ({
  useImportCanva: () => ({
    connectionStatus: 'disconnected',
    designs: [],
    isLoadingDesigns: false,
    isDesignsError: false,
    isFetchingNextPage: false,
    loadMoreRef: { current: null },
    searchText: '',
    hasSearchQuery: false,
    preparingDesignId: null,
    parsedDesign: null,
    isImporting: false,
    layerSearchText: '',
    filteredLayers: [],
    selectedLayerIds: [],
    layerTargetTypes: {},
    selectedLayerCount: 0,
    hasUnresolvedTargetType: false,
    areAllVisibleLayersSelected: false,
    isSomeVisibleLayerSelected: false,
    handleSearchTextChange: vi.fn(),
    handleConnect: vi.fn(),
    handleSelectDesign: vi.fn(),
    handleChangeDesign: vi.fn(),
    handleLayerSearchTextChange: vi.fn(),
    handleLayerSelectionChange: vi.fn(),
    handleSelectAllVisibleLayers: vi.fn(),
    handleLayerTargetTypeChange: vi.fn(),
    handleImportLayers: vi.fn(),
    reset: vi.fn(),
  }),
}));

vi.mock('@/hooks/artwork/listing/useCreateArtworkFromScratch', () => ({
  useCreateArtworkFromScratch: () => ({
    isOpen: false,
    isCreating: false,
    open: vi.fn(),
    setIsOpen: vi.fn(),
    handleSubmit: vi.fn(),
    selectedOptionId: null,
    widthInput: '',
    heightInput: '',
    resolutionInput: '',
    unit: 'px',
    isAspectRatioLocked: true,
    dimensionError: null,
    resolutionError: null,
    canSubmit: false,
    selectOption: vi.fn(),
    setWidthValue: vi.fn(),
    setHeightValue: vi.fn(),
    setResolutionValue: vi.fn(),
    setUnitValue: vi.fn(),
    setAspectRatioLockedValue: vi.fn(),
  }),
}));

// jsdom has no IntersectionObserver; useArtworkFilters' infinite-scroll
// effect only needs the constructor to exist and observe/disconnect to be
// callable — it never fires an intersection in these tests.
class FakeIntersectionObserver {
  observe = vi.fn();
  disconnect = vi.fn();
  unobserve = vi.fn();
}

beforeEach(() => {
  resetArtworkApi(artworkApi);
  pushMock.mockClear();
  replaceMock.mockClear();
  vi.stubGlobal('IntersectionObserver', FakeIntersectionObserver);
  artworkApi.findAll.mockResolvedValue(listPage([]));
  artworkApi.findAllInFolder.mockResolvedValue(listPage([]));
});

function renderView(props: { folderId?: string } = {}) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <ArtworkView {...props} />
    </QueryClientProvider>,
  );
}

describe('ArtworkView — browsing', () => {
  it('shows the item grid with project and folder subtitles', async () => {
    artworkApi.findAll.mockResolvedValue(
      listPage([aProject(1, 'Summer poster'), aFolder(2, 'Campaigns', 3)]),
    );

    renderView();

    expect(await screen.findByText('Summer poster')).toBeInTheDocument();
    expect(screen.getByText('Edited Jan 2, 2026')).toBeInTheDocument();
    expect(screen.getByText('Campaigns')).toBeInTheDocument();
    expect(screen.getByText('3 Projects')).toBeInTheDocument();
  });

  it('shows a skeleton while loading and nothing else', () => {
    artworkApi.findAll.mockReturnValue(new Promise(() => {})); // never resolves
    renderView();

    expect(screen.getByRole('status', { name: 'Loading artworks' })).toBeInTheDocument();
  });

  it('shows an error message when the list fails to load', async () => {
    artworkApi.findAll.mockRejectedValue(new Error('network down'));
    renderView();

    expect(await screen.findByText('Failed to load artworks.')).toBeInTheDocument();
  });

  it('shows the root empty state when there are no artworks', async () => {
    renderView();
    expect(await screen.findByText('Create your first artwork')).toBeInTheDocument();
  });

  it('shows the search empty state when a search has no matches', async () => {
    artworkApi.findAll.mockResolvedValue(listPage([aProject(1, 'Summer poster')]));
    renderView();
    await screen.findByText('Summer poster');

    const user = userEvent.setup();
    await user.type(screen.getByPlaceholderText('Search by name...'), 'zzz-none{Enter}');

    expect(await screen.findByText('No result found')).toBeInTheDocument();
  });

  it('clears search and shows results again', async () => {
    artworkApi.findAll.mockResolvedValue(listPage([aProject(1, 'Summer poster')]));
    renderView();
    await screen.findByText('Summer poster');

    const user = userEvent.setup();
    const searchInput = screen.getByPlaceholderText('Search by name...');
    await user.type(searchInput, 'zzz-none{Enter}');
    await screen.findByText('No result found');

    await user.clear(searchInput);
    await user.click(screen.getByRole('button', { name: /clear/i }));

    expect(await screen.findByText('Summer poster')).toBeInTheDocument();
  });

  it('shows the folder empty state inside an empty folder', async () => {
    artworkApi.findAll.mockResolvedValue(listPage([aFolder(2, 'Campaigns', 0)]));
    artworkApi.findAllInFolder.mockResolvedValue(listPage([]));

    renderView({ folderId: '2' });

    expect(await screen.findByText('This folder is empty')).toBeInTheDocument();
  });

  it('hides the Type filter select inside a folder', async () => {
    artworkApi.findAll.mockResolvedValue(listPage([aFolder(2, 'Campaigns', 1)]));
    artworkApi.findAllInFolder.mockResolvedValue(listPage([aProject(10, 'Poster A')]));

    renderView({ folderId: '2' });

    await screen.findByText('Poster A');
    expect(screen.queryByRole('button', { name: /filter artwork type/i })).toBeNull();
  });

  it('redirects to /artwork with a warning toast when the folder no longer exists', async () => {
    const toast = (await import('@/components/system/Toast/Toast')).default;
    artworkApi.findAll.mockResolvedValue(listPage([]));
    artworkApi.findAllInFolder.mockRejectedValue({ statusCode: 404 });

    renderView({ folderId: '999' });

    await waitFor(() => {
      expect(replaceMock).toHaveBeenCalledWith('/artwork');
    });
    expect(toast.warn).toHaveBeenCalledWith('Folder no longer exists.');
  });

  it('does not fetch a next page while inside a folder even if more root pages exist', async () => {
    artworkApi.findAll.mockResolvedValue(listPage([aFolder(2, 'Campaigns', 1)]));
    artworkApi.findAllInFolder.mockResolvedValue(
      listPage([aProject(10, 'Poster A')], { currentPage: 1, totalPages: 3 }),
    );

    renderView({ folderId: '2' });
    await screen.findByText('Poster A');

    // findAllInFolder is called once per query key change, not repeatedly for
    // a next page — with only one page of props, it should only be called once.
    expect(artworkApi.findAllInFolder).toHaveBeenCalledTimes(1);
  });

  it('opens a project through a real link to its editor route (V1)', async () => {
    artworkApi.findAll.mockResolvedValue(listPage([aProject(1, 'Summer poster')]));
    renderView();

    const title = await screen.findByRole('link', { name: 'Summer poster' });
    expect(title).toHaveAttribute('href', '/artwork/editor/1');
  });

  it('opens a folder through a real link to its folder route (V1)', async () => {
    artworkApi.findAll.mockResolvedValue(listPage([aFolder(2, 'Campaigns', 0)]));
    renderView();

    const title = await screen.findByRole('link', { name: 'Campaigns' });
    expect(title).toHaveAttribute('href', '/artwork/folder/2');
  });

  it('lists the card menu items for a root-level project, in order', async () => {
    artworkApi.findAll.mockResolvedValue(listPage([aProject(1, 'Summer poster')]));
    renderView();
    await screen.findByText('Summer poster');

    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Actions for Summer poster' }));

    const menu = screen.getByRole('menu');
    const items = within(menu)
      .getAllByRole('menuitem')
      .map((item) => item.textContent);
    expect(items).toEqual(['Rename', 'Duplicate', 'Move to folder', 'Delete']);
  });

  it('adds "Remove from folder" to a project\'s menu only inside a folder', async () => {
    artworkApi.findAll.mockResolvedValue(listPage([aFolder(2, 'Campaigns', 1)]));
    artworkApi.findAllInFolder.mockResolvedValue(listPage([aProject(10, 'Poster A')]));
    renderView({ folderId: '2' });
    await screen.findByText('Poster A');

    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Actions for Poster A' }));

    const menu = screen.getByRole('menu');
    const items = within(menu)
      .getAllByRole('menuitem')
      .map((item) => item.textContent);
    expect(items).toEqual([
      'Rename',
      'Duplicate',
      'Move to folder',
      'Remove from folder',
      'Delete',
    ]);
  });

  it("lists only Rename and Delete for a folder's menu", async () => {
    artworkApi.findAll.mockResolvedValue(listPage([aFolder(2, 'Campaigns', 0)]));
    renderView();
    await screen.findByText('Campaigns');

    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Actions for Campaigns' }));

    const menu = screen.getByRole('menu');
    const items = within(menu)
      .getAllByRole('menuitem')
      .map((item) => item.textContent);
    expect(items).toEqual(['Rename', 'Delete']);
  });

  it('gives a folder no selection checkbox', async () => {
    artworkApi.findAll.mockResolvedValue(
      listPage([aProject(1, 'Summer poster'), aFolder(2, 'Campaigns', 0)]),
    );
    renderView();
    await screen.findByText('Summer poster');

    expect(screen.getByRole('checkbox', { name: 'Select Summer poster' })).toBeInTheDocument();
    expect(screen.queryByRole('checkbox', { name: 'Select Campaigns' })).toBeNull();
  });
});

describe('ArtworkView — card shell (V1–V4)', () => {
  it('reaches a project title by keyboard alone (V1)', async () => {
    artworkApi.findAll.mockResolvedValue(listPage([aProject(1, 'Summer poster')]));
    renderView();
    const title = await screen.findByRole('link', { name: 'Summer poster' });

    // A real <a href> is naturally in the tab order and takes focus, unlike
    // the old <div onClick> card, which keyboard users could never reach.
    title.focus();

    expect(title).toHaveFocus();
  });

  it('shows the "…" menu on keyboard focus, not only on hover (V2)', async () => {
    artworkApi.findAll.mockResolvedValue(listPage([aProject(1, 'Summer poster')]));
    renderView();
    await screen.findByText('Summer poster');

    const menuButton = screen.getByRole('button', { name: 'Actions for Summer poster' });
    // CardActionsMenu's trigger is reachable and reveals itself on
    // group-focus-within — the old card only revealed it on :hover.
    menuButton.focus();

    expect(menuButton).toHaveFocus();
    expect(menuButton.className).toContain('group-focus-within:opacity-100');
  });

  it('toggles a project via click in selection mode instead of navigating (V3)', async () => {
    artworkApi.findAll.mockResolvedValue(
      listPage([aProject(1, 'Poster A'), aProject(2, 'Poster B')]),
    );
    renderView();
    await screen.findByText('Poster A');

    const user = userEvent.setup();
    // Enter selection mode by picking the first card.
    await user.click(screen.getByRole('checkbox', { name: 'Select Poster A' }));
    expect(screen.getByRole('checkbox', { name: 'Select Poster A' })).toBeChecked();

    // Clicking the second card's title now toggles it instead of navigating.
    await user.click(screen.getByRole('link', { name: 'Poster B' }));

    expect(pushMock).not.toHaveBeenCalled();
    expect(screen.getByRole('checkbox', { name: 'Select Poster B' })).toBeChecked();
  });

  it('still opens a folder by click while in selection mode (V3 exception)', async () => {
    artworkApi.findAll.mockResolvedValue(
      listPage([aProject(1, 'Poster A'), aFolder(2, 'Campaigns', 0)]),
    );
    renderView();
    await screen.findByText('Poster A');

    const user = userEvent.setup();
    await user.click(screen.getByRole('checkbox', { name: 'Select Poster A' }));
    // Folders never get a selection prop (isFolder branch passes undefined),
    // so AssetCardTitle's isSelecting toggle-instead-of-navigate branch never
    // applies to it — its link click is left to navigate normally, unlike a
    // project's link in the same selection mode.
    const folderLink = screen.getByRole('link', { name: 'Campaigns' });
    await user.click(folderLink);

    expect(folderLink).toHaveAttribute('href', '/artwork/folder/2');
    expect(screen.getByRole('checkbox', { name: 'Select Poster A' })).toBeChecked();
  });

  it("frames a selected project card with the listing's own selected tile style (V4)", async () => {
    artworkApi.findAll.mockResolvedValue(listPage([aProject(1, 'Poster A')]));
    renderView();
    await screen.findByText('Poster A');

    const user = userEvent.setup();
    const checkbox = screen.getByRole('checkbox', { name: 'Select Poster A' });
    const media = checkbox.parentElement?.parentElement as HTMLElement;
    // The artwork listing keeps its pre-refactor framed tile (artwork.module.css),
    // not the shared outline ring, so the frame is always there and only its
    // selected variant is added on selection.
    expect(media.className).toContain('artworkPreview');
    expect(media.className).not.toContain('artworkPreviewSelected');

    await user.click(checkbox);

    expect(media.className).toContain('artworkPreviewSelected');
  });
});

describe('ArtworkView — folder header (V7)', () => {
  it('makes the "Artwork" breadcrumb a real link to /artwork (V7)', async () => {
    artworkApi.findAll.mockResolvedValue(listPage([aFolder(2, 'Campaigns', 0)]));
    artworkApi.findAllInFolder.mockResolvedValue(listPage([]));
    renderView({ folderId: '2' });

    const crumb = await screen.findByRole('link', { name: 'Artwork' });
    expect(crumb).toHaveAttribute('href', '/artwork');
  });

  it('hides the app header while inside a folder and restores it on leave', async () => {
    artworkApi.findAll.mockResolvedValue(listPage([aFolder(2, 'Campaigns', 0)]));
    artworkApi.findAllInFolder.mockResolvedValue(listPage([]));
    const { unmount } = renderView({ folderId: '2' });

    await waitFor(() => expect(useSidebarStore.getState().topNavigationVisible).toBe(false));

    unmount();
    expect(useSidebarStore.getState().topNavigationVisible).toBe(true);
  });

  it('keeps the app header at the root', async () => {
    artworkApi.findAll.mockResolvedValue(listPage([aFolder(2, 'Campaigns', 0)]));
    renderView();
    await screen.findByText('Campaigns');

    expect(useSidebarStore.getState().topNavigationVisible).toBe(true);
  });
});

// The load-more spinner (V10: role='status' + aria-label='Loading more
// artworks') only renders once hasNextPage && isFetchingNextPage are both
// true, which are React Query internals driven by a real, in-flight
// useInfiniteQuery fetch. Forcing that through the mocked API — a fetch
// that never resolves, combined with manually firing the
// IntersectionObserver callback — caused onLoadMore to refire on every
// render and the test process ran out of memory. Given the change is a
// two-attribute addition to static markup, this is verified by reading the
// JSX directly (ArtworkView.tsx) rather than by an automated test whose own
// harness is this fragile.
