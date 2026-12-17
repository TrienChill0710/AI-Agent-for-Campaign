/**
 * Regression: save / draft lifecycle of the multi-page artwork document.
 *
 * - A real save deletes the client-side draft, so the next visit does not
 *   offer to recover already-persisted edits.
 * - The update payload carries only the dirty pages, each layout tagged with
 *   its `pageId`; a name-only save sends no `layouts`.
 * - Drafts hold only unsaved pages; restore drops pages deleted on the server
 *   and discards drafts written before server-backed pages.
 *
 * The SDK, navigation, toast and font-sync are mocked; the draft storage keeps
 * its real snapshot/key helpers while `getDraft`/`saveDraft`/`clearDraft` are
 * spies so the assertions observe calls without needing IndexedDB.
 */
import { act, renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useArtworkDocument } from '@/hooks/artwork/editor/useArtworkDocument';
import { useArtworkDraftAutoSave } from '@/hooks/artwork/editor/useArtworkDraftAutoSave';
import type {
  ArtworkLayoutResponseDto,
  ArtworkResponseDto,
  UpdateArtworkDto,
} from '@/lib/api/types.gen';
import { artworkContentKey } from '@makeit-pod/core/artwork/pages/artworkPages';
import { readDraftDocument } from '@/lib/artwork/artworkDraftStorage';
import { pageDoc, seedPages } from '@/stores/artwork/__tests__/artworkPagesTestFixtures';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';

const mocks = vi.hoisted(() => ({
  findOne: vi.fn(),
  update: vi.fn(),
  create: vi.fn(),
  getDraft: vi.fn(),
  saveDraft: vi.fn(),
  clearDraft: vi.fn(),
  replace: vi.fn(),
  toastSuccess: vi.fn(),
}));

vi.mock('@/lib/api/sdk.gen', () => ({
  ArtWork: {
    artworkControllerFindOne: mocks.findOne,
    artworkControllerUpdate: mocks.update,
    artworkControllerCreate: mocks.create,
  },
}));

vi.mock('@/hooks/artwork/editor/artworkUserFonts', () => ({
  syncArtworkUserFonts: vi.fn().mockResolvedValue(undefined),
}));

vi.mock('@/components/system/Toast/Toast', () => ({
  default: { success: mocks.toastSuccess, danger: vi.fn() },
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: mocks.replace }),
  useSearchParams: () => ({ get: () => null }),
}));

vi.mock('@/lib/artwork/artworkDraftStorage', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/artwork/artworkDraftStorage')>();
  return {
    ...actual,
    getDraft: mocks.getDraft,
    saveDraft: mocks.saveDraft,
    clearDraft: mocks.clearDraft,
  };
});

const PAGE_A = 500;
const PAGE_B = 501;

function layoutDto(id: number, pageId: number): ArtworkLayoutResponseDto {
  return {
    id,
    pageId,
    artworkId: 5,
    name: `Layout #${id}`,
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
  };
}

/** Two-page artwork: page A has layout 301, page B has layout 302. */
function artworkDto(
  updatedAt = '2026-09-23T00:00:00.000Z',
  layouts = [layoutDto(301, PAGE_A), layoutDto(302, PAGE_B)],
): ArtworkResponseDto {
  return {
    id: 5,
    shopId: 1,
    type: 'ARTWORK',
    name: 'Test Artwork',
    renderOrder: 0,
    visible: true,
    locked: false,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt,
    pages: [
      { id: PAGE_A, artworkId: 5, name: 'Front', sortOrder: 0 },
      { id: PAGE_B, artworkId: 5, name: 'Back', sortOrder: 1 },
    ],
    layouts,
  } as ArtworkResponseDto;
}

const ok = (data: ArtworkResponseDto) => ({ data: { data, message: 'ok', timestamp: '' } });
const store = () => useArtworkEditorStore.getState();

/** A real canvas edit on the active page (moves its first board, records history). */
function editActivePage(dx = 40): void {
  const board = store().layoutItems.find((item) => !item.isCanvas);
  if (!board) throw new Error('expected a board');
  act(() => {
    store().moveLayout(board.id, board.xCoordinate + dx, board.yCoordinate);
    store().commitCanvas();
  });
}

function sentBody(): UpdateArtworkDto {
  return mocks.update.mock.calls[0][0].body;
}

let queryClient: QueryClient;

function Wrapper({ children }: { children: ReactNode }): React.ReactElement {
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}

async function renderLoaded() {
  const view = renderHook(() => useArtworkDocument('5'), { wrapper: Wrapper });
  await waitFor(() => expect(view.result.current.name).toBe('Test Artwork'));
  return view;
}

beforeEach(() => {
  queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  for (const mock of Object.values(mocks)) mock.mockReset();
  mocks.getDraft.mockResolvedValue(null);
  mocks.saveDraft.mockResolvedValue(undefined);
  mocks.clearDraft.mockResolvedValue(undefined);
  mocks.findOne.mockResolvedValue(ok(artworkDto()));
  mocks.update.mockResolvedValue(ok(artworkDto()));
  useArtworkEditorStore.setState({ persistedContentKey: null });
  seedPages([1]);
});

describe('artwork document — load, dirty, save', () => {
  it('loads every page and starts clean', async () => {
    const { result } = await renderLoaded();

    expect(store().pageMeta.map((page) => page.name)).toEqual(['Front', 'Back']);
    expect(store().activePageId).toBe(PAGE_A);
    expect(store().pageContents[PAGE_B]?.some((item) => item.id === '302')).toBe(true);
    expect(result.current.dirty).toBe(false);
    expect(mocks.getDraft).toHaveBeenCalledWith('5');
  });

  it('a canvas edit makes the document dirty and marks only that page', async () => {
    const { result } = await renderLoaded();

    act(() => store().switchPage(PAGE_B));
    editActivePage();

    expect(store().dirtyPageIds).toEqual([PAGE_B]);
    expect(result.current.dirty).toBe(true);
  });

  it('saves only the dirty pages, each layout tagged with its pageId, then clears the draft', async () => {
    const { result } = await renderLoaded();
    mocks.clearDraft.mockClear();

    act(() => store().switchPage(PAGE_B));
    editActivePage();
    act(() => result.current.save());

    await waitFor(() => expect(mocks.clearDraft).toHaveBeenCalledWith('5'));
    const body = sentBody();
    expect(body.layouts?.map((layout) => [layout.id, layout.pageId])).toEqual([[302, PAGE_B]]);
    expect(body.layouts?.[0]).toMatchObject({ xCoordinate: 40, width: 500, height: 500 });
    expect(store().dirtyPageIds).toEqual([]);
    expect(store().persistedContentKey).toBe('[]');
    expect(mocks.replace).toHaveBeenCalled();
  });

  it('an edit saved before the 100ms auto-commit fires is still sent', async () => {
    const { result } = await renderLoaded();
    act(() => store().moveLayout('301', 25, 0)); // no commitCanvas: debounce still pending
    expect(store().dirtyPageIds).toEqual([]);

    act(() => result.current.save());

    await waitFor(() => expect(mocks.update).toHaveBeenCalledTimes(1));
    expect(sentBody().layouts?.map((layout) => [layout.id, layout.xCoordinate])).toEqual([
      [301, 25],
    ]);
  });

  it('saveSilently keeps edits made while the request was in flight', async () => {
    const { result } = await renderLoaded();
    editActivePage();
    let respond!: (value: unknown) => void;
    mocks.update.mockReturnValue(new Promise((resolve) => (respond = resolve)));

    let saving!: Promise<void>;
    act(() => {
      saving = result.current.saveSilently();
    });
    await waitFor(() => expect(mocks.update).toHaveBeenCalledTimes(1)); // request sent
    editActivePage(5); // edit during the request
    await act(async () => {
      respond(ok(artworkDto(undefined, [layoutDto(901, PAGE_A), layoutDto(302, PAGE_B)])));
      await saving;
    });

    expect(store().layoutItems.find((item) => item.id === '301')?.xCoordinate).toBe(45);
    expect(store().dirtyPageIds).toEqual([PAGE_A]);
  });

  it('a name-only save sends no layouts', async () => {
    const { result } = await renderLoaded();

    act(() => result.current.setName('Renamed'));
    expect(result.current.dirty).toBe(true);
    act(() => result.current.save());

    await waitFor(() => expect(mocks.update).toHaveBeenCalledTimes(1));
    expect(sentBody()).toEqual({ name: 'Renamed' });
  });

  it('a failed save keeps the edited content and leaves the document dirty', async () => {
    mocks.update.mockRejectedValue(new Error('boom'));
    const { result } = await renderLoaded();

    editActivePage();
    act(() => result.current.save());

    await waitFor(() => expect(mocks.update).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(result.current.isSaving).toBe(false));
    expect(store().layoutItems.find((item) => item.id === '301')?.xCoordinate).toBe(40);
    expect(store().dirtyPageIds).toEqual([PAGE_A]);
    expect(result.current.dirty).toBe(true);
  });

  it('saveSilently stays in the editor and adopts the server ids of the saved state', async () => {
    const { result } = await renderLoaded();
    editActivePage();
    // The server answers with page A's layout re-created under a new id.
    mocks.update.mockResolvedValue(
      ok(artworkDto(undefined, [layoutDto(901, PAGE_A), layoutDto(302, PAGE_B)])),
    );

    await act(() => result.current.saveSilently());

    expect(mocks.replace).not.toHaveBeenCalled();
    expect(mocks.toastSuccess).not.toHaveBeenCalled();
    expect(store().layoutItems.some((item) => item.id === '901')).toBe(true);
    expect(store().activePageId).toBe(PAGE_A);
    expect(store().dirtyPageIds).toEqual([]);
  });

  it('deletes the `__new__` draft when a brand-new artwork is created', async () => {
    mocks.create.mockResolvedValue(ok(artworkDto()));
    const { result } = renderHook(() => useArtworkDocument(undefined), { wrapper: Wrapper });

    expect(result.current.dirty).toBe(true); // a new artwork is always saveable
    act(() => result.current.save());

    await waitFor(() => expect(mocks.clearDraft).toHaveBeenCalledWith('__new__'));
    expect(mocks.create).toHaveBeenCalledTimes(1);
  });
});

describe('artwork document — draft recovery', () => {
  const OLD_SERVER = '2026-09-01T00:00:00.000Z';
  const draftOf = (snapshot: unknown) => ({
    id: '5',
    name: 'Draft of Test Artwork',
    snapshot,
    contentKey: 'x',
    savedAt: Date.now(),
  });
  const draftDoc = (pages = [pageDoc(PAGE_B, 1, 'Back')]) => ({
    pages,
    activePageId: PAGE_B,
    dirtyPageIds: pages.map((page) => page.id),
  });

  beforeEach(() => {
    mocks.findOne.mockResolvedValue(ok(artworkDto(OLD_SERVER)));
  });

  it('surfaces a draft newer than the server, and Discard deletes it', async () => {
    mocks.getDraft.mockResolvedValue(draftOf(draftDoc()));
    const { result } = renderHook(() => useArtworkDocument('5'), { wrapper: Wrapper });

    await waitFor(() => expect(result.current.pendingDraft).not.toBeNull());
    expect(result.current.name).toBe('Untitled Artwork');

    act(() => result.current.discardDraft());

    expect(mocks.clearDraft).toHaveBeenCalledWith('5');
    await waitFor(() => expect(result.current.name).toBe('Test Artwork'));
    expect(store().dirtyPageIds).toEqual([]);
  });

  it('Restore applies the unsaved page over the server document and keeps it dirty', async () => {
    mocks.getDraft.mockResolvedValue(draftOf(draftDoc()));
    const { result } = renderHook(() => useArtworkDocument('5'), { wrapper: Wrapper });
    await waitFor(() => expect(result.current.pendingDraft).not.toBeNull());

    act(() => result.current.restoreDraft());

    expect(result.current.name).toBe('Draft of Test Artwork');
    expect(store().activePageId).toBe(PAGE_B);
    expect(store().layoutItems.some((item) => item.id === `board-${PAGE_B}`)).toBe(true);
    expect(store().pageMeta.map((page) => page.name)).toEqual(['Front', 'Back']);
    expect(store().dirtyPageIds).toEqual([PAGE_B]);
    expect(result.current.dirty).toBe(true);
  });

  it('Restore drops draft pages deleted on the server since', async () => {
    mocks.getDraft.mockResolvedValue(draftOf(draftDoc([pageDoc(999, 2, 'Gone')])));
    const { result } = renderHook(() => useArtworkDocument('5'), { wrapper: Wrapper });
    await waitFor(() => expect(result.current.pendingDraft).not.toBeNull());

    act(() => result.current.restoreDraft());

    expect(store().pageMeta.map((page) => page.id)).toEqual([PAGE_A, PAGE_B]);
    // The draft's active page (B) still exists on the server, so it stays active.
    expect(store().activePageId).toBe(PAGE_B);
    expect(store().dirtyPageIds).toEqual([]);
  });

  it('discards a draft written before server-backed pages', async () => {
    mocks.getDraft.mockResolvedValue(
      draftOf({ layoutItems: [], activeLayoutId: '', selectedLayoutIds: [] }),
    );
    const { result } = renderHook(() => useArtworkDocument('5'), { wrapper: Wrapper });

    await waitFor(() => expect(result.current.name).toBe('Test Artwork'));
    expect(result.current.pendingDraft).toBeNull();
    expect(mocks.clearDraft).toHaveBeenCalledWith('5');
  });
});

describe('useArtworkDraftAutoSave — drafts hold only unsaved pages', () => {
  beforeEach(() => {
    seedPages([PAGE_A, PAGE_B]);
    useArtworkEditorStore.setState({ persistedContentKey: '[]' });
  });

  it('skips the write while no page is dirty', () => {
    vi.useFakeTimers();
    try {
      const { unmount } = renderHook(() => useArtworkDraftAutoSave(5, 'Test Artwork'));
      act(() => {
        vi.advanceTimersByTime(4000);
      });
      expect(mocks.saveDraft).not.toHaveBeenCalled();
      unmount();
    } finally {
      vi.useRealTimers();
    }
  });

  it('writes a draft with the dirty page only', () => {
    vi.useFakeTimers();
    try {
      const { unmount } = renderHook(() => useArtworkDraftAutoSave(5, 'Test Artwork'));
      editActivePage();
      act(() => {
        vi.advanceTimersByTime(4000);
      });

      expect(mocks.saveDraft).toHaveBeenCalledTimes(1);
      const [key, name, snapshot, contentKey] = mocks.saveDraft.mock.calls[0];
      expect([key, name]).toEqual(['5', 'Test Artwork']);
      expect(snapshot.pages.map((page: { id: number }) => page.id)).toEqual([PAGE_A]);
      expect(snapshot.dirtyPageIds).toEqual([PAGE_A]);
      expect(contentKey).toBe(artworkContentKey(readDraftDocument()));
      unmount();
    } finally {
      vi.useRealTimers();
    }
  });

  // #660: leaving the editor before the autosave delay must not lose the last edits.
  it('writes the pending draft when the editor unmounts before the autosave delay', () => {
    vi.useFakeTimers();
    try {
      const { unmount } = renderHook(() => useArtworkDraftAutoSave(5, 'Test Artwork'));
      editActivePage(40);
      act(() => {
        vi.advanceTimersByTime(1000);
      });
      expect(mocks.saveDraft).not.toHaveBeenCalled();

      unmount();

      expect(mocks.saveDraft).toHaveBeenCalledTimes(1);
      const [, , snapshot, contentKey] = mocks.saveDraft.mock.calls[0];
      expect(snapshot.dirtyPageIds).toEqual([PAGE_A]);
      expect(contentKey).toBe(artworkContentKey(readDraftDocument()));
    } finally {
      vi.useRealTimers();
    }
  });

  it('commits an edit still inside the 100ms auto-commit window before writing on unmount', () => {
    vi.useFakeTimers();
    try {
      const { unmount } = renderHook(() => useArtworkDraftAutoSave(5, 'Test Artwork'));
      const board = store().layoutItems.find((item) => !item.isCanvas);
      if (!board) throw new Error('expected a board');
      act(() => store().moveLayout(board.id, board.xCoordinate + 25, board.yCoordinate));
      expect(store().dirtyPageIds).toEqual([]);

      unmount();

      expect(mocks.saveDraft).toHaveBeenCalledTimes(1);
      const [, , snapshot] = mocks.saveDraft.mock.calls[0];
      expect(snapshot.dirtyPageIds).toEqual([PAGE_A]);
      const saved = snapshot.pages[0].layoutItems.find(
        (item: { id: string }) => item.id === board.id,
      );
      expect(saved.xCoordinate).toBe(board.xCoordinate + 25);
    } finally {
      vi.useRealTimers();
    }
  });

  it('writes nothing on unmount when the server already holds the content', () => {
    vi.useFakeTimers();
    try {
      const { unmount } = renderHook(() => useArtworkDraftAutoSave(5, 'Test Artwork'));
      unmount();
      expect(mocks.saveDraft).not.toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });

  it('simulates the save race: a debounce pending during a real save does not rewrite the draft', () => {
    vi.useFakeTimers();
    try {
      renderHook(() => useArtworkDraftAutoSave(5, 'Test Artwork'));
      editActivePage(); // autosave scheduled (3.5s)…

      // …a real save succeeds → dirty cleared + persisted baseline updated…
      act(() => {
        store().clearDirtyPages([PAGE_A]);
        store().setPersistedContentKey('[]');
      });

      // …and the pending autosave tick fires — it must NOT write.
      act(() => {
        vi.advanceTimersByTime(4000);
      });
      expect(mocks.saveDraft).not.toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });
});
