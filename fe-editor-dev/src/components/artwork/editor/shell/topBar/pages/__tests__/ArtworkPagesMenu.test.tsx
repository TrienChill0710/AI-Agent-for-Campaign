import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import ArtworkPagesMenu from '@/components/artwork/editor/shell/topBar/pages/ArtworkPagesMenu';
import DeleteModal from '@/components/modal/DeleteModal';
import GeneralModal from '@/components/modal/GeneralModal';
import { MAX_ARTWORK_PAGES } from '@/constants/artworkEditor.constants';
import { ARTWORK_ONBOARDING_STORAGE_KEY } from '@/constants/editor.constants';
import type { PageResponseDto } from '@/lib/api/types.gen';
import { useModalStore } from '@/stores/modalStore';
import { seedPages } from '@/stores/artwork/__tests__/artworkPagesTestFixtures';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';

const api = vi.hoisted(() => ({
  createPage: vi.fn(),
  updatePage: vi.fn(),
  duplicatePage: vi.fn(),
  deletePages: vi.fn(),
  reorderPages: vi.fn(),
}));

vi.mock('@/lib/api/sdk.gen', () => ({
  ArtWork: {
    artworkControllerCreatePage: api.createPage,
    artworkControllerUpdatePage: api.updatePage,
    artworkControllerDuplicatePage: api.duplicatePage,
    artworkControllerDeletePages: api.deletePages,
    artworkControllerReorderPages: api.reorderPages,
  },
}));

const ARTWORK_ID = 88;
const store = () => useArtworkEditorStore.getState();
const pageNames = () => store().pageMeta.map((page) => page.name);

function pageResponse(id: number, name: string, sortOrder: number): PageResponseDto {
  return {
    id,
    artworkId: ARTWORK_ID,
    name,
    sortOrder,
    layouts: [
      {
        id: id * 10,
        pageId: id,
        artworkId: ARTWORK_ID,
        name: 'Layout #1',
        background: { type: 'transparent' },
        hidden: false,
        locked: false,
        zCoordinate: 0,
        isCanvas: false,
        width: 500,
        height: 500,
        xCoordinate: 0,
        yCoordinate: 0,
        createdAt: '',
        updatedAt: '',
        layers: [],
      },
    ],
  };
}

/** A promise the test resolves by hand — to observe the in-flight (loading) state. */
function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

beforeEach(() => {
  vi.clearAllMocks();
  seedPages([1]);
  useModalStore.setState((s) => ({
    deleteModal: { ...s.deleteModal, isOpen: false },
    generalModal: { ...s.generalModal, isOpen: false, component: undefined },
  }));
  // These tests exercise the dropdown itself, not the first-open onboarding
  // panel (covered separately) — seed "seen" so it never renders here.
  localStorage.setItem(ARTWORK_ONBOARDING_STORAGE_KEY, JSON.stringify({ 'pages-intro': true }));
});

function renderMenu(
  options: { artworkId?: number | null; saveSilently?: () => Promise<void> } = {},
) {
  const saveSilently = options.saveSilently ?? vi.fn().mockResolvedValue(undefined);
  render(
    <>
      <ArtworkPagesMenu
        artworkId={options.artworkId === undefined ? ARTWORK_ID : options.artworkId}
        saveSilently={saveSilently}
      />
      <DeleteModal />
      <GeneralModal />
    </>,
  );
  return { saveSilently };
}

async function openDropdown() {
  await userEvent.click(screen.getByRole('button', { name: /Pages \d+/ }));
  return screen.findByRole('dialog', { name: 'Pages' });
}

async function openRowMenu(index = 0) {
  await userEvent.click(screen.getAllByRole('button', { name: 'Page actions' })[index]);
}

describe('ArtworkPagesMenu', () => {
  it('shows the page count and is disabled for an artwork without id', () => {
    renderMenu({ artworkId: null });
    expect(screen.getByRole('button', { name: 'Pages 1' })).toBeDisabled();
  });

  it('New calls the API, shows a spinner while pending, then appends the page at the end', async () => {
    const request = deferred<{ data: { data: PageResponseDto } }>();
    api.createPage.mockReturnValue(request.promise);
    renderMenu();
    await openDropdown();

    await userEvent.click(screen.getByRole('button', { name: 'New' }));

    expect(api.createPage).toHaveBeenCalledWith(
      // The new page inherits the selected page's dimensions.
      expect.objectContaining({ path: { artworkId: ARTWORK_ID }, body: { sourcePageId: 1 } }),
    );
    expect(await screen.findByLabelText('Adding page')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /New/ })).toBeDisabled();

    request.resolve({ data: { data: pageResponse(2, 'Page 2', 1) } });

    await waitFor(() => expect(pageNames()).toEqual(['Page 1', 'Page 2']));
    expect(store().activePageId).toBe(2);
    expect(await screen.findByText('Page 2')).toBeInTheDocument();
  });

  it('disables New once the artwork has reached the page limit', async () => {
    seedPages(Array.from({ length: MAX_ARTWORK_PAGES }, (_, index) => index + 1));
    renderMenu();
    await openDropdown();

    const newButton = screen.getByRole('button', { name: 'New' });
    expect(newButton).toBeDisabled();
    await userEvent.click(newButton);
    expect(api.createPage).not.toHaveBeenCalled();
  });

  it('keeps New enabled below the page limit', async () => {
    seedPages(Array.from({ length: MAX_ARTWORK_PAGES - 1 }, (_, index) => index + 1));
    renderMenu();
    await openDropdown();

    expect(screen.getByRole('button', { name: 'New' })).toBeEnabled();
  });

  it('scrolls the list to the open page when the dropdown opens', async () => {
    // jsdom has no layout: give rows real positions (40px each) and a 340px viewport.
    const scrollTops = new WeakMap<Element, number>();
    const scrollTop = vi
      .spyOn(HTMLElement.prototype, 'scrollTop', 'get')
      .mockImplementation(function (this: HTMLElement) {
        return scrollTops.get(this) ?? 0;
      });
    const setScrollTop = vi
      .spyOn(HTMLElement.prototype, 'scrollTop', 'set')
      .mockImplementation(function (this: HTMLElement, value: number) {
        scrollTops.set(this, value);
      });
    const clientHeight = vi
      .spyOn(HTMLElement.prototype, 'clientHeight', 'get')
      .mockReturnValue(340);
    const rect = vi
      .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
      .mockImplementation(function (this: HTMLElement) {
        const top = this.getAttribute('aria-current') === 'true' ? 19 * 40 : 0;
        return {
          top,
          height: 40,
          bottom: top + 40,
          left: 0,
          right: 0,
          width: 0,
          x: 0,
          y: top,
        } as DOMRect;
      });
    try {
      seedPages(Array.from({ length: MAX_ARTWORK_PAGES }, (_, index) => index + 1));
      store().switchPage(MAX_ARTWORK_PAGES);
      renderMenu();
      await openDropdown();

      const activeRow = screen.getByRole('button', { name: `Page ${MAX_ARTWORK_PAGES}` });
      expect(activeRow).toHaveAttribute('aria-current', 'true');
      // Row top 760 centred in a 340px list: 760 - (340 - 40) / 2.
      expect(setScrollTop).toHaveBeenCalledWith(610);
    } finally {
      scrollTop.mockRestore();
      setScrollTop.mockRestore();
      clientHeight.mockRestore();
      rect.mockRestore();
    }
  });

  it('switches to the picked page and closes the dropdown', async () => {
    seedPages([1, 2]);
    store().switchPage(1);
    renderMenu();
    await openDropdown();

    await userEvent.click(screen.getByRole('button', { name: 'Page 2' }));

    expect(store().activePageId).toBe(2);
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Pages' })).toBeNull());
  });

  it('hides "Delete page" when only 1 page exists', async () => {
    renderMenu();
    await openDropdown();
    await openRowMenu();

    expect(await screen.findByRole('menuitem', { name: 'Rename' })).toBeInTheDocument();
    expect(await screen.findByRole('menuitem', { name: 'Duplicate' })).toBeInTheDocument();
    expect(screen.queryByRole('menuitem', { name: 'Delete page' })).toBeNull();
  });

  it('deletes a page on confirm through the API', async () => {
    seedPages([1, 2]);
    api.deletePages.mockResolvedValue({ data: { data: null } });
    renderMenu();
    await openDropdown();
    await openRowMenu(0);
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Delete page' }));

    const dialog = await screen.findByRole('dialog', { name: 'Confirm delete' });
    expect(within(dialog).getByText('Delete "Page 1"?')).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Delete' }));

    await waitFor(() => expect(store().pageMeta.map((page) => page.id)).toEqual([2]));
    expect(api.deletePages).toHaveBeenCalledWith(
      expect.objectContaining({ path: { artworkId: ARTWORK_ID }, body: { ids: [1] } }),
    );
    expect(store().activePageId).toBe(2);
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Confirm delete' })).toBeNull(),
    );
  });

  it('names the targeted page (not the active one) in the delete confirm title', async () => {
    seedPages([1, 2, 3]);
    store().switchPage(3);
    renderMenu();
    await openDropdown();
    await openRowMenu(0);
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Delete page' }));

    const dialog = await screen.findByRole('dialog', { name: 'Confirm delete' });
    expect(within(dialog).getByText('Delete "Page 1"?')).toBeInTheDocument();
    expect(within(dialog).queryByText('Delete this page?')).toBeNull();
    expect(api.deletePages).not.toHaveBeenCalled();
  });

  it('commits a rename on Enter (optimistic, then the server name)', async () => {
    api.updatePage.mockResolvedValue({ data: { data: pageResponse(1, 'Front', 0) } });
    renderMenu();
    await openDropdown();
    await openRowMenu();
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Rename' }));

    const input = await screen.findByRole('textbox', { name: 'Page name' });
    await userEvent.clear(input);
    await userEvent.type(input, '  Front  {Enter}');

    expect(api.updatePage).toHaveBeenCalledWith(
      expect.objectContaining({
        path: { artworkId: ARTWORK_ID, pageId: 1 },
        body: { name: 'Front' },
      }),
    );
    await waitFor(() => expect(pageNames()).toEqual(['Front']));
  });

  it('rolls a rename back when the API rejects it', async () => {
    api.updatePage.mockRejectedValue({ message: 'Name must not contain HTML' });
    renderMenu();
    await openDropdown();
    await openRowMenu();
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Rename' }));

    const input = await screen.findByRole('textbox', { name: 'Page name' });
    await userEvent.clear(input);
    await userEvent.type(input, '<b>x</b>{Enter}');

    await waitFor(() => expect(api.updatePage).toHaveBeenCalled());
    await waitFor(() => expect(pageNames()).toEqual(['Page 1']));
  });

  it('cancels a rename on Escape without calling the API', async () => {
    renderMenu();
    await openDropdown();
    await openRowMenu();
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Rename' }));

    const input = await screen.findByRole('textbox', { name: 'Page name' });
    await userEvent.type(input, ' edited{Escape}');

    expect(pageNames()).toEqual(['Page 1']);
    expect(api.updatePage).not.toHaveBeenCalled();
    // Esc only leaves rename mode: the Pages dropdown stays open with the old name.
    const dropdown = screen.getByRole('dialog', { name: 'Pages' });
    expect(screen.queryByRole('textbox', { name: 'Page name' })).toBeNull();
    expect(within(dropdown).getByText('Page 1')).toBeInTheDocument();
  });

  it('duplicates a clean page straight away, inserting the copy right below its source', async () => {
    seedPages([1, 2]);
    api.duplicatePage.mockResolvedValue({ data: { data: pageResponse(3, 'Page 1 (copy)', 1) } });
    const { saveSilently } = renderMenu();
    await openDropdown();
    await openRowMenu(0);
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Duplicate' }));

    await waitFor(() => expect(pageNames()).toEqual(['Page 1', 'Page 1 (copy)', 'Page 2']));
    expect(store().activePageId).toBe(3);
    expect(saveSilently).not.toHaveBeenCalled();
  });

  it('asks to save first when duplicating a page with unsaved changes', async () => {
    store().markPageDirty(1);
    api.duplicatePage.mockResolvedValue({ data: { data: pageResponse(2, 'Page 1 (copy)', 1) } });
    const { saveSilently } = renderMenu();
    await openDropdown();
    await openRowMenu();
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Duplicate' }));

    expect(await screen.findByText('Save changes before duplicating?')).toBeInTheDocument();
    expect(api.duplicatePage).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole('button', { name: 'Save & duplicate' }));

    await waitFor(() => expect(api.duplicatePage).toHaveBeenCalled());
    expect(saveSilently).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(pageNames()).toEqual(['Page 1', 'Page 1 (copy)']));
  });

  it('does not duplicate when the save before duplicating fails', async () => {
    store().markPageDirty(1);
    const saveSilently = vi.fn().mockRejectedValue(new Error('offline'));
    renderMenu({ saveSilently });
    await openDropdown();
    await openRowMenu();
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Duplicate' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Save & duplicate' }));

    await waitFor(() => expect(saveSilently).toHaveBeenCalled());
    expect(api.duplicatePage).not.toHaveBeenCalled();
    expect(store().pendingPageOp).toBeNull();
  });

  describe('Pages onboarding (first open)', () => {
    beforeEach(() => {
      localStorage.removeItem(ARTWORK_ONBOARDING_STORAGE_KEY);
    });

    it('shows onboarding on first open, and "Got it" persists + hides it, dropdown stays open', async () => {
      renderMenu();
      await openDropdown();

      const onboarding = screen.getByRole('dialog', { name: 'Pages onboarding' });
      expect(onboarding).toBeInTheDocument();
      expect(
        within(onboarding).getByText(/Create a page for each part of your product/),
      ).toBeInTheDocument();

      await userEvent.click(screen.getByRole('button', { name: 'Got it' }));

      expect(screen.queryByRole('dialog', { name: 'Pages onboarding' })).toBeNull();
      expect(screen.getByRole('dialog', { name: 'Pages' })).toBeInTheDocument();
      expect(JSON.parse(localStorage.getItem(ARTWORK_ONBOARDING_STORAGE_KEY) ?? '{}')).toEqual({
        'pages-intro': true,
      });
    });

    it('never shows onboarding again after being marked seen', async () => {
      localStorage.setItem(ARTWORK_ONBOARDING_STORAGE_KEY, JSON.stringify({ 'pages-intro': true }));
      renderMenu();
      await openDropdown();

      expect(screen.queryByRole('dialog', { name: 'Pages onboarding' })).toBeNull();
    });

    it('"View tutorial" opens the tutorial in a new tab and hides onboarding until the next open', async () => {
      const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);
      renderMenu();
      await openDropdown();

      await userEvent.click(screen.getByRole('button', { name: 'View tutorial' }));

      expect(openSpy).toHaveBeenCalledWith(expect.any(String), '_blank', 'noopener,noreferrer');
      // Panel + blurred backdrop gone, Pages dropdown still open, not marked as seen.
      expect(screen.queryByRole('dialog', { name: 'Pages onboarding' })).toBeNull();
      expect(screen.getByRole('dialog', { name: 'Pages' })).toBeInTheDocument();
      expect(localStorage.getItem(ARTWORK_ONBOARDING_STORAGE_KEY)).toBeNull();

      // Close and reopen the dropdown — "Got it" was never pressed, so it shows again.
      await userEvent.keyboard('{Escape}');
      await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Pages' })).toBeNull());
      await openDropdown();
      expect(screen.getByRole('dialog', { name: 'Pages onboarding' })).toBeInTheDocument();
      openSpy.mockRestore();
    });
  });
});
