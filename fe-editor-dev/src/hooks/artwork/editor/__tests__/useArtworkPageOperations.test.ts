import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  MAX_ARTWORK_PAGES,
  MAX_PAGES_REACHED_TOAST,
  PAGE_SUCCESS_TOAST,
} from '@/constants/artworkEditor.constants';
import { useArtworkPageOperations } from '@/hooks/artwork/editor/useArtworkPageOperations';
import { seedPages } from '@/stores/artwork/__tests__/artworkPagesTestFixtures';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';

const api = vi.hoisted(() => ({
  createPage: vi.fn(),
  reorderPages: vi.fn(),
  deletePages: vi.fn(),
  duplicatePage: vi.fn(),
  updatePage: vi.fn(),
}));

vi.mock('@/lib/api/sdk.gen', () => ({
  ArtWork: {
    artworkControllerCreatePage: api.createPage,
    artworkControllerReorderPages: api.reorderPages,
    artworkControllerDeletePages: api.deletePages,
    artworkControllerDuplicatePage: api.duplicatePage,
    artworkControllerUpdatePage: api.updatePage,
  },
}));

const toastDanger = vi.hoisted(() => vi.fn());
const toastSuccess = vi.hoisted(() => vi.fn());
vi.mock('@/components/system/Toast/Toast', () => ({
  default: { danger: toastDanger, success: toastSuccess },
}));

const ARTWORK_ID = 7;
const store = () => useArtworkEditorStore.getState();
const order = () => store().pageMeta.map((page) => page.id);
const metaResponse = (ids: number[]) => ({
  data: {
    data: ids.map((id, sortOrder) => ({
      id,
      artworkId: ARTWORK_ID,
      name: `P${id}`,
      sortOrder,
      layouts: [],
    })),
  },
});

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

beforeEach(() => {
  vi.clearAllMocks();
  seedPages([1, 2, 3]);
});

describe('useArtworkPageOperations', () => {
  it('reorder is optimistic and sends every page id in the new order', async () => {
    api.reorderPages.mockResolvedValue(metaResponse([2, 1, 3]));
    const { result } = renderHook(() => useArtworkPageOperations(ARTWORK_ID));

    await act(() => result.current.reorderPages(1, 1));

    expect(api.reorderPages).toHaveBeenCalledWith(
      expect.objectContaining({ path: { artworkId: ARTWORK_ID }, body: { ids: [2, 1, 3] } }),
    );
    expect(order()).toEqual([2, 1, 3]);
    expect(store().pendingPageOp).toBeNull();
  });

  it('applies only the latest reorder response when drags overlap', async () => {
    const first = deferred<ReturnType<typeof metaResponse>>();
    const second = deferred<ReturnType<typeof metaResponse>>();
    api.reorderPages.mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise);
    const { result } = renderHook(() => useArtworkPageOperations(ARTWORK_ID));

    let firstCall!: Promise<void>;
    let secondCall!: Promise<void>;
    act(() => {
      firstCall = result.current.reorderPages(1, 1); // [2,1,3]
    });
    act(() => {
      secondCall = result.current.reorderPages(3, 0); // [3,2,1]
    });
    expect(order()).toEqual([3, 2, 1]);

    await act(async () => {
      second.resolve(metaResponse([3, 2, 1]));
      await secondCall;
      first.resolve(metaResponse([2, 1, 3])); // stale — must be ignored
      await firstCall;
    });

    expect(order()).toEqual([3, 2, 1]);
    expect(store().pendingPageOp).toBeNull();
  });

  it('rolls back to the last confirmed order and toasts when reorder fails', async () => {
    api.reorderPages.mockRejectedValue(new Error('network'));
    const { result } = renderHook(() => useArtworkPageOperations(ARTWORK_ID));

    await act(() => result.current.reorderPages(1, 2));

    expect(order()).toEqual([1, 2, 3]);
    expect(toastDanger).toHaveBeenCalled();
  });

  it('rolls back to the order the server last accepted when a newer reorder fails', async () => {
    const first = deferred<ReturnType<typeof metaResponse>>();
    const second = deferred<ReturnType<typeof metaResponse>>();
    api.reorderPages.mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise);
    const { result } = renderHook(() => useArtworkPageOperations(ARTWORK_ID));

    let firstCall!: Promise<void>;
    let secondCall!: Promise<void>;
    act(() => {
      firstCall = result.current.reorderPages(1, 1); // [2,1,3]
    });
    act(() => {
      secondCall = result.current.reorderPages(3, 0); // [3,2,1]
    });

    await act(async () => {
      first.resolve(metaResponse([2, 1, 3])); // server accepted the first drag
      await firstCall;
      second.reject(new Error('network'));
      await secondCall;
    });

    expect(order()).toEqual([2, 1, 3]);
  });

  it('runs one exclusive operation at a time', async () => {
    const pending = deferred<unknown>();
    api.deletePages.mockReturnValue(pending.promise);
    const { result } = renderHook(() => useArtworkPageOperations(ARTWORK_ID));

    let deleting!: Promise<boolean>;
    act(() => {
      deleting = result.current.deletePage(2);
    });
    expect(store().pendingPageOp).toEqual({ type: 'delete', pageId: 2 });

    await act(async () => {
      expect(await result.current.addPage()).toBe(false);
      await result.current.reorderPages(1, 2);
    });
    expect(api.createPage).not.toHaveBeenCalled();
    expect(api.reorderPages).not.toHaveBeenCalled();

    await act(async () => {
      pending.resolve({ data: { data: null } });
      await deleting;
    });
    expect(order()).toEqual([1, 3]);
    expect(store().pendingPageOp).toBeNull();
  });

  it('is a no-op without an artwork id', async () => {
    const { result } = renderHook(() => useArtworkPageOperations(null));

    expect(result.current.isAvailable).toBe(false);
    await act(async () => {
      expect(await result.current.addPage()).toBe(false);
    });
    expect(api.createPage).not.toHaveBeenCalled();
  });

  it('creates the new page from the selected page so it inherits its dimensions', async () => {
    store().switchPage(3);
    api.createPage.mockResolvedValue({
      data: { data: { id: 4, artworkId: ARTWORK_ID, name: 'P4', sortOrder: 3, layouts: [] } },
    });
    const { result } = renderHook(() => useArtworkPageOperations(ARTWORK_ID));

    await act(async () => {
      await result.current.addPage();
    });

    expect(api.createPage).toHaveBeenCalledWith(
      expect.objectContaining({ path: { artworkId: ARTWORK_ID }, body: { sourcePageId: 3 } }),
    );
  });

  it('duplicate inserts the copy right below its source, opens it and toasts', async () => {
    api.duplicatePage.mockResolvedValue({
      data: {
        data: { id: 9, artworkId: ARTWORK_ID, name: 'P1 (copy)', sortOrder: 1, layouts: [] },
      },
    });
    const { result } = renderHook(() => useArtworkPageOperations(ARTWORK_ID));

    await act(async () => {
      await result.current.duplicatePage(1);
    });

    expect(order()).toEqual([1, 9, 2, 3]);
    expect(store().activePageId).toBe(9);
    expect(toastSuccess).toHaveBeenCalledWith(PAGE_SUCCESS_TOAST.duplicate);
  });

  describe('success toast', () => {
    const page = (id: number, name = `P${id}`) => ({
      data: { data: { id, artworkId: ARTWORK_ID, name, sortOrder: id, layouts: [] } },
    });

    it('confirms add, rename, duplicate and delete once the server accepts them', async () => {
      api.createPage.mockResolvedValue(page(4));
      api.updatePage.mockResolvedValue(page(1, 'Front'));
      api.duplicatePage.mockResolvedValue(page(5));
      api.deletePages.mockResolvedValue({ data: { data: null } });
      const { result } = renderHook(() => useArtworkPageOperations(ARTWORK_ID));

      await act(async () => {
        await result.current.addPage();
        await result.current.renamePage(1, 'Front');
        await result.current.duplicatePage(1);
        await result.current.deletePage(2);
      });

      expect(toastSuccess.mock.calls.map(([title]) => title)).toEqual([
        PAGE_SUCCESS_TOAST.add,
        PAGE_SUCCESS_TOAST.rename,
        PAGE_SUCCESS_TOAST.duplicate,
        PAGE_SUCCESS_TOAST.delete,
      ]);
      expect(toastDanger).not.toHaveBeenCalled();
    });

    it('shows no success toast when the operation fails', async () => {
      api.deletePages.mockRejectedValue(new Error('network'));
      const { result } = renderHook(() => useArtworkPageOperations(ARTWORK_ID));

      await act(async () => {
        await result.current.deletePage(1);
      });

      expect(toastSuccess).not.toHaveBeenCalled();
      expect(toastDanger).toHaveBeenCalled();
      expect(order()).toEqual([1, 2, 3]);
    });
  });

  describe('page limit', () => {
    const fullIds = Array.from({ length: MAX_ARTWORK_PAGES }, (_, index) => index + 1);
    const pageResponse = (id: number) => ({
      data: { data: { id, artworkId: ARTWORK_ID, name: `P${id}`, sortOrder: id, layouts: [] } },
    });

    it('adds a page while under the limit', async () => {
      seedPages(fullIds.slice(1));
      api.createPage.mockResolvedValue(pageResponse(99));
      const { result } = renderHook(() => useArtworkPageOperations(ARTWORK_ID));

      let ok = false;
      await act(async () => {
        ok = await result.current.addPage();
      });

      expect(ok).toBe(true);
      expect(store().pageMeta).toHaveLength(MAX_ARTWORK_PAGES);
      expect(toastDanger).not.toHaveBeenCalled();
    });

    it('blocks add and duplicate at the limit without calling the API', async () => {
      seedPages(fullIds);
      const { result } = renderHook(() => useArtworkPageOperations(ARTWORK_ID));

      let added = true;
      let duplicated = true;
      await act(async () => {
        added = await result.current.addPage();
        duplicated = await result.current.duplicatePage(1);
      });

      expect(added).toBe(false);
      expect(duplicated).toBe(false);
      expect(api.createPage).not.toHaveBeenCalled();
      expect(api.duplicatePage).not.toHaveBeenCalled();
      expect(toastDanger).toHaveBeenCalledWith(MAX_PAGES_REACHED_TOAST);
      expect(store().pageMeta).toHaveLength(MAX_ARTWORK_PAGES);
      expect(store().pendingPageOp).toBeNull();
    });
  });
});
