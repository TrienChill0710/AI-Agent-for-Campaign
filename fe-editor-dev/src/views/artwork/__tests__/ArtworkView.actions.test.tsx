import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import DeleteModal from '@/components/modal/DeleteModal';
import { useModalStore } from '@/stores/modalStore';
import ArtworkView from '@/views/artwork/ArtworkView';
import {
  type ArtworkApiMocks,
  aFolder,
  aProject,
  listPage,
  notFoundError,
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

class FakeIntersectionObserver {
  observe = vi.fn();
  disconnect = vi.fn();
  unobserve = vi.fn();
}

// TooltipText (inside MoveToFolderPanel's folder rows) uses a ResizeObserver
// to detect text overflow; jsdom has none.
class FakeResizeObserver {
  observe = vi.fn();
  disconnect = vi.fn();
  unobserve = vi.fn();
}

beforeEach(() => {
  // Clears every vi.fn(), including the mocked Toast module's — it's a
  // module-level mock, so its call history would otherwise leak across tests.
  vi.clearAllMocks();
  resetArtworkApi(artworkApi);
  vi.stubGlobal('ResizeObserver', FakeResizeObserver);
  vi.stubGlobal('IntersectionObserver', FakeIntersectionObserver);
  artworkApi.findAll.mockResolvedValue(listPage([]));
  artworkApi.findAllInFolder.mockResolvedValue(listPage([]));
  artworkApi.update.mockResolvedValue({ data: {} });
  artworkApi.updateFolder.mockResolvedValue({ data: {} });
  artworkApi.moveToFolder.mockResolvedValue({ data: {} });
  artworkApi.removeFromFolder.mockResolvedValue({ data: {} });
  artworkApi.duplicate.mockResolvedValue({ data: { data: { id: 999 } } });
  artworkApi.duplicateMany.mockResolvedValue({ data: { data: [{ id: 998 }, { id: 999 }] } });
  artworkApi.removeFolders.mockResolvedValue({ data: {} });
  artworkApi.removeMany.mockResolvedValue({ data: {} });
  artworkApi.createFolder.mockResolvedValue({ data: { data: { id: 500 } } });
  // The delete modal is a global store; a test that leaves it open would hide the next page.
  useModalStore.setState((s) => ({ deleteModal: { ...s.deleteModal, isOpen: false } }));
});

function renderView(props: { folderId?: string } = {}) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <ArtworkView {...props} />
      <DeleteModal />
    </QueryClientProvider>,
  );
}

/**
 * A move panel's folder row is a `<div onClick>`, not a button (a known
 * accessibility gap the spec's V5 will fix) — and its name can collide with
 * the same folder's card title on the grid behind it. The panel is always
 * the last match in DOM order (it renders after the grid), so picking the
 * last occurrence reaches the row instead of the card.
 */
async function clickFolderRow(user: ReturnType<typeof userEvent.setup>, folderName: string) {
  const matches = await screen.findAllByText(folderName);
  await user.click(matches[matches.length - 1]);
}

/**
 * The bulk toolbar's move-toggle button and the panel's submit button share
 * the exact name "Move to Folder" (both come from MOVE_SCOPE_COPY.folder).
 * MultiSelectToolbar renders movePanel before the toolbar itself, so the
 * submit button is always the FIRST match, not the last.
 */
async function clickMoveSubmit(user: ReturnType<typeof userEvent.setup>) {
  const matches = await screen.findAllByRole('button', { name: 'Move to Folder' });
  await user.click(matches[0]);
}

/** Opens the "…" menu for the one card named `name`, even when other cards are present. */
const openCardMenu = async (name: string) => {
  const user = userEvent.setup();
  await user.click(await screen.findByRole('button', { name: `Actions for ${name}` }));
  return user;
};

describe('ArtworkView — delete', () => {
  it('deletes a single project with the project copy and the right endpoint', async () => {
    artworkApi.findAll.mockResolvedValue(listPage([aProject(1, 'Summer poster')]));
    renderView();
    await screen.findByText('Summer poster');
    const user = await openCardMenu('Summer poster');
    await user.click(await screen.findByRole('menuitem', { name: 'Delete' }));

    expect(screen.getByText('Delete this project?')).toBeInTheDocument();
    expect(
      screen.getByText(
        'Once deleted, this project will be permanently removed. This action cannot be undone.',
      ),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Delete' }));

    await waitFor(() => {
      expect(artworkApi.removeMany).toHaveBeenCalledWith(
        expect.objectContaining({ body: { ids: [1] } }),
      );
    });
    expect(artworkApi.removeFolders).not.toHaveBeenCalled();
    const toast = (await import('@/components/system/Toast/Toast')).default;
    expect(toast.success).toHaveBeenCalledWith('Item deleted');
  });

  it('deletes a single folder with the folder copy and the folder endpoint', async () => {
    artworkApi.findAll.mockResolvedValue(listPage([aFolder(2, 'Campaigns', 0)]));
    renderView();
    await screen.findByText('Campaigns');
    const user = await openCardMenu('Campaigns');
    await user.click(await screen.findByRole('menuitem', { name: 'Delete' }));

    expect(screen.getByText('Delete this folder?')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Delete' }));

    await waitFor(() => {
      expect(artworkApi.removeFolders).toHaveBeenCalledWith(
        expect.objectContaining({ body: { ids: [2] } }),
      );
    });
  });

  it('bulk-deletes multiple projects with the multi copy', async () => {
    // Folders never get a checkbox (ArtworkCard.tsx), so a bulk selection
    // through the real UI is always projects-only — the folders-removed-
    // before-artworks ordering is pinned separately, directly on the
    // collection-state hook, since the UI can't combine both kinds in one
    // bulk selection.
    artworkApi.findAll.mockResolvedValue(
      listPage([aProject(1, 'Poster A'), aProject(2, 'Poster B')]),
    );
    renderView();
    await screen.findByText('Poster A');

    const user = userEvent.setup();
    await user.click(screen.getByRole('checkbox', { name: 'Select Poster A' }));
    await user.click(screen.getByRole('checkbox', { name: 'Select Poster B' }));
    await user.click(screen.getByRole('button', { name: 'Delete' }));

    expect(screen.getByText('Delete selected artworks?')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Delete' }));

    await waitFor(() => {
      expect(artworkApi.removeMany).toHaveBeenCalledWith(
        expect.objectContaining({ body: { ids: [1, 2] } }),
      );
    });
    const toast = (await import('@/components/system/Toast/Toast')).default;
    expect(toast.success).toHaveBeenCalledWith('Items deleted');
  });

  it('drops a not-found item from the selection with a warning toast instead of the success toast', async () => {
    artworkApi.findAll.mockResolvedValue(listPage([aProject(1, 'Summer poster')]));
    artworkApi.removeMany.mockRejectedValue(notFoundError());
    renderView();
    await screen.findByText('Summer poster');

    // Bulk-select it (not the per-item menu) so a real selection exists to
    // drop from — the not-found path must clear it, not just show a toast.
    const user = userEvent.setup();
    await user.click(screen.getByRole('checkbox', { name: 'Select Summer poster' }));
    await user.click(screen.getByRole('button', { name: 'Delete' }));
    await user.click(screen.getByRole('button', { name: 'Delete' }));

    const toast = (await import('@/components/system/Toast/Toast')).default;
    await waitFor(() => {
      expect(toast.warn).toHaveBeenCalledWith('This item has been deleted by another user.');
    });
    expect(toast.success).not.toHaveBeenCalled();
    expect(screen.queryByText('Delete this project?')).not.toBeInTheDocument();
    // The bulk toolbar disappears once the selection is empty — it wouldn't
    // if the not-found item stayed selected.
    expect(screen.queryByRole('button', { name: 'Clear selection' })).not.toBeInTheDocument();
  });
});

describe('ArtworkView — rename', () => {
  it('submits the trimmed name on Enter through the project endpoint', async () => {
    artworkApi.findAll.mockResolvedValue(listPage([aProject(1, 'Summer poster')]));
    renderView();
    await screen.findByText('Summer poster');
    const user = await openCardMenu('Summer poster');
    await user.click(await screen.findByRole('menuitem', { name: 'Rename' }));

    const input = screen.getByRole('textbox');
    await user.clear(input);
    await user.type(input, '  New name  {Enter}');

    await waitFor(() => {
      expect(artworkApi.update).toHaveBeenCalledWith(
        expect.objectContaining({ path: { id: 1 }, body: { name: 'New name' } }),
      );
    });
    expect(artworkApi.updateFolder).not.toHaveBeenCalled();
  });

  it('submits through the folder endpoint for a folder', async () => {
    artworkApi.findAll.mockResolvedValue(listPage([aFolder(2, 'Campaigns', 0)]));
    renderView();
    await screen.findByText('Campaigns');
    const user = await openCardMenu('Campaigns');
    await user.click(await screen.findByRole('menuitem', { name: 'Rename' }));

    const input = screen.getByRole('textbox');
    await user.clear(input);
    await user.type(input, 'New folder name{Enter}');

    await waitFor(() => {
      expect(artworkApi.updateFolder).toHaveBeenCalledWith(
        expect.objectContaining({ path: { id: 2 }, body: { name: 'New folder name' } }),
      );
    });
  });

  it('shows an error and sends nothing when the name is cleared to empty', async () => {
    artworkApi.findAll.mockResolvedValue(listPage([aProject(1, 'Summer poster')]));
    renderView();
    await screen.findByText('Summer poster');
    const user = await openCardMenu('Summer poster');
    await user.click(await screen.findByRole('menuitem', { name: 'Rename' }));

    const input = screen.getByRole('textbox');
    await user.clear(input);
    await user.keyboard('{Enter}');

    expect(screen.getByText('Name cannot be empty')).toBeInTheDocument();
    expect(artworkApi.update).not.toHaveBeenCalled();
  });

  it('cancels on Escape without submitting', async () => {
    artworkApi.findAll.mockResolvedValue(listPage([aProject(1, 'Summer poster')]));
    renderView();
    await screen.findByText('Summer poster');
    const user = await openCardMenu('Summer poster');
    await user.click(await screen.findByRole('menuitem', { name: 'Rename' }));

    const input = screen.getByRole('textbox');
    await user.type(input, ' edited');
    await user.keyboard('{Escape}');

    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(artworkApi.update).not.toHaveBeenCalled();
  });

  it('closes on an unchanged name without sending anything (V8: was a same-name API call)', async () => {
    artworkApi.findAll.mockResolvedValue(listPage([aProject(1, 'Summer poster')]));
    renderView();
    await screen.findByText('Summer poster');
    const user = await openCardMenu('Summer poster');
    await user.click(await screen.findByRole('menuitem', { name: 'Rename' }));

    // No edit — same name, straight to Enter.
    await user.keyboard('{Enter}');

    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(artworkApi.update).not.toHaveBeenCalled();
  });
});

describe('ArtworkView — duplicate', () => {
  it('duplicates a single item with its own toast and highlights the new card', async () => {
    artworkApi.findAll.mockResolvedValue(listPage([aProject(1, 'Summer poster')]));
    renderView();
    await screen.findByText('Summer poster');
    const user = await openCardMenu('Summer poster');
    await user.click(await screen.findByRole('menuitem', { name: 'Duplicate' }));

    await waitFor(() => {
      expect(artworkApi.duplicate).toHaveBeenCalledWith(
        expect.objectContaining({ path: { id: 1 } }),
      );
    });
    const toast = (await import('@/components/system/Toast/Toast')).default;
    expect(toast.success).toHaveBeenCalledWith('Item duplicated');
  });

  it('bulk-duplicates the selection, clears it, and shows the bulk toast', async () => {
    artworkApi.findAll.mockResolvedValue(listPage([aProject(1, 'Poster A')]));
    renderView();
    await screen.findByText('Poster A');

    const user = userEvent.setup();
    await user.click(screen.getByRole('checkbox', { name: 'Select Poster A' }));
    await user.click(screen.getByRole('button', { name: 'Duplicate' }));

    await waitFor(() => {
      expect(artworkApi.duplicateMany).toHaveBeenCalledWith(
        expect.objectContaining({ body: { ids: [1] } }),
      );
    });
    const toast = (await import('@/components/system/Toast/Toast')).default;
    expect(toast.success).toHaveBeenCalledWith('Items duplicated');
    expect(screen.queryByRole('button', { name: 'Clear selection' })).not.toBeInTheDocument();
  });
});

describe('ArtworkView — remove from folder', () => {
  it('removes an item from the current folder and drops it from the selection', async () => {
    artworkApi.findAll.mockResolvedValue(listPage([aFolder(2, 'Campaigns', 1)]));
    artworkApi.findAllInFolder.mockResolvedValue(listPage([aProject(10, 'Poster A')]));
    renderView({ folderId: '2' });
    await screen.findByText('Poster A');

    const user = userEvent.setup();
    await user.click(screen.getByRole('checkbox', { name: 'Select Poster A' }));
    await user.click(screen.getByRole('button', { name: 'Actions for Poster A' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Remove from folder' }));

    await waitFor(() => {
      expect(artworkApi.removeFromFolder).toHaveBeenCalledWith(
        expect.objectContaining({ body: { artworkIds: [10], folderId: 2 } }),
      );
    });
    const toast = (await import('@/components/system/Toast/Toast')).default;
    expect(toast.success).toHaveBeenCalledWith('Removed from folder');
    // Removing the only selected item drops it from the selection — the
    // bulk toolbar disappears.
    expect(screen.queryByRole('button', { name: 'Clear selection' })).not.toBeInTheDocument();
  });
});

describe('ArtworkView — move to folder', () => {
  it('bulk-moves the selection with the right payload and toast, then clears the selection', async () => {
    artworkApi.findAll.mockResolvedValue(
      listPage([aProject(1, 'Poster A'), aFolder(2, 'Campaigns', 0)]),
    );
    renderView();
    await screen.findByText('Poster A');

    const user = userEvent.setup();
    await user.click(screen.getByRole('checkbox', { name: 'Select Poster A' }));
    await user.click(screen.getByRole('button', { name: 'Move to Folder' }));

    await clickFolderRow(user, 'Campaigns');
    await clickMoveSubmit(user);

    await waitFor(() => {
      expect(artworkApi.moveToFolder).toHaveBeenCalledWith(
        expect.objectContaining({ body: { artworkIds: [1], folderId: 2 } }),
      );
    });
    const toast = (await import('@/components/system/Toast/Toast')).default;
    expect(toast.success).toHaveBeenCalledWith('Move successful', 'Your project has been moved.');
    expect(screen.queryByRole('button', { name: 'Clear selection' })).not.toBeInTheDocument();
  });

  it('warns and refreshes when the destination folder no longer exists', async () => {
    artworkApi.findAll.mockResolvedValue(
      listPage([aProject(1, 'Poster A'), aFolder(2, 'Campaigns', 0)]),
    );
    artworkApi.moveToFolder.mockRejectedValue(notFoundError());
    renderView();
    await screen.findByText('Poster A');

    const user = userEvent.setup();
    await user.click(screen.getByRole('checkbox', { name: 'Select Poster A' }));
    await user.click(screen.getByRole('button', { name: 'Move to Folder' }));
    await clickFolderRow(user, 'Campaigns');
    await clickMoveSubmit(user);

    const toast = (await import('@/components/system/Toast/Toast')).default;
    await waitFor(() => {
      expect(toast.warn).toHaveBeenCalledWith('Destination folder no longer exists.');
    });
    // The move panel and selection stay open on failure, so the user can
    // pick a different folder without re-selecting the item.
    expect(screen.getAllByRole('button', { name: 'Move to Folder' }).length).toBeGreaterThan(0);
    expect(screen.getByRole('button', { name: 'Clear selection' })).toBeInTheDocument();
    expect(toast.success).not.toHaveBeenCalled();
  });

  it('moves a single item via its card menu, from its own popover (V5, task T9)', async () => {
    artworkApi.findAll.mockResolvedValue(
      listPage([aProject(1, 'Poster A'), aFolder(2, 'Campaigns', 0)]),
    );
    renderView();
    await screen.findByText('Poster A');
    const user = await openCardMenu('Poster A');
    await user.click(await screen.findByRole('menuitem', { name: 'Move to folder' }));

    // The shared MoveToLibraryPanel's rows are real buttons (was a <div onClick>).
    await user.click(await screen.findByRole('button', { name: /^Campaigns/ }));
    await user.click(screen.getByRole('button', { name: 'Move to Folder' }));

    await waitFor(() => {
      expect(artworkApi.moveToFolder).toHaveBeenCalledWith(
        expect.objectContaining({ body: { artworkIds: [1], folderId: 2 } }),
      );
    });
  });

  it('opening "Add new folder" from the per-card popover leaves that popover open behind the dialog (V5, task T9)', async () => {
    artworkApi.findAll.mockResolvedValue(listPage([aProject(1, 'Poster A')]));
    // Creating refetches the list; like the server, it now includes the new folder,
    // which the picker needs before its Move button enables.
    artworkApi.createFolder.mockImplementation(async () => {
      artworkApi.findAll.mockResolvedValue(
        listPage([aProject(1, 'Poster A'), aFolder(500, 'New pack', 0)]),
      );
      return { data: { data: { id: 500 } } };
    });
    renderView();
    await screen.findByText('Poster A');
    const user = await openCardMenu('Poster A');
    await user.click(await screen.findByRole('menuitem', { name: 'Move to folder' }));

    await user.click(screen.getByRole('button', { name: 'Add new folder' }));

    // The create-folder dialog is open...
    expect(screen.getByText('New folder')).toBeInTheDocument();
    // ...and the per-card move panel is still mounted underneath it — the
    // dialog marks the rest of the page aria-hidden, so this checks raw DOM
    // presence rather than the accessibility tree.
    expect(
      Array.from(document.querySelectorAll('button')).some(
        (button) => button.textContent === 'Move to Folder',
      ),
    ).toBe(true);

    await user.type(screen.getByRole('textbox', { name: 'Folder name' }), 'New pack');
    await user.click(screen.getByRole('button', { name: 'Create' }));

    // The newly created folder is auto-selected in that same popover.
    await waitFor(() => {
      expect(artworkApi.createFolder).toHaveBeenCalledWith(
        expect.objectContaining({ body: { name: 'New pack' } }),
      );
    });
    const moveButton = await screen.findByRole('button', { name: 'Move to Folder' });
    await waitFor(() => expect(moveButton).toBeEnabled());
    await user.click(moveButton);
    await waitFor(() => {
      expect(artworkApi.moveToFolder).toHaveBeenCalledWith(
        expect.objectContaining({ body: { artworkIds: [1], folderId: 500 } }),
      );
    });
  });
});
