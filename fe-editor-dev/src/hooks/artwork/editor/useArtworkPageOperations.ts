'use client';

import { useCallback, useMemo, useRef } from 'react';
import toast from '@/components/system/Toast/Toast';
import {
  MAX_ARTWORK_PAGES,
  MAX_PAGES_REACHED_TOAST,
  PAGE_SUCCESS_TOAST,
} from '@/constants/artworkEditor.constants';
import { ArtWork } from '@/lib/api/sdk.gen';
import { normalizePageName } from '@makeit-pod/core/artwork/pages/artworkPageNaming';
import { movePage, type ArtworkPageMeta } from '@makeit-pod/core/artwork/pages/artworkPages';
import { pageResponseToPage } from '@makeit-pod/core/artwork/serialization/artworkPagesApiAdapter';
import type { PendingPageOperation } from '@/stores/artwork/pageSlice';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import { apiErrorMessage } from '@/utils/apiError.util';
import { artworkLayerSet } from '@/lib/artwork/layerSet';
import { toCorePageResponse } from '@/lib/artwork/core-dto-word-search-shim';

const store = () => useArtworkEditorStore.getState();

/** Page ops that run through `runExclusive` — each confirms success with a toast. */
type ExclusivePageOperation = PendingPageOperation & { type: keyof typeof PAGE_SUCCESS_TOAST };

/** True while another page fits under MAX_ARTWORK_PAGES; toasts once the cap is reached. */
function checkPageLimit(): boolean {
  if (store().pageMeta.length < MAX_ARTWORK_PAGES) return true;
  toast.danger(MAX_PAGES_REACHED_TOAST);
  return false;
}

/**
 * Server-first page operations (artwork-page-api.md §5.2): each call hits the
 * Page API immediately and applies the response to the store. One operation
 * at a time (`pendingPageOp`) — the UI shows a spinner where the user acted.
 * Reorder is optimistic; only the latest reorder response is applied and a
 * failure rolls back to the last server-confirmed order. Never invalidates
 * the artwork query (a refetch would re-hydrate and drop unsaved edits).
 *
 * `artworkId === null` (unsaved new artwork) → every operation is a no-op.
 */
export function useArtworkPageOperations(artworkId: number | null) {
  const reorderSeqRef = useRef(0);
  const confirmedOrderRef = useRef<ArtworkPageMeta[] | null>(null);

  /** Runs `request` as the single pending page op; toasts success, or toasts and returns false on failure. */
  const runExclusive = useCallback(
    async (op: ExclusivePageOperation, label: string, request: (id: number) => Promise<void>) => {
      if (artworkId === null || store().pendingPageOp !== null) return false;
      store().setPendingPageOp(op);
      try {
        await request(artworkId);
        toast.success(PAGE_SUCCESS_TOAST[op.type]);
        return true;
      } catch (error) {
        toast.danger(apiErrorMessage(error, `${label} failed. Please try again.`));
        return false;
      } finally {
        store().setPendingPageOp(null);
      }
    },
    [artworkId],
  );

  const addPage = useCallback(
    async () =>
      checkPageLimit() &&
      runExclusive({ type: 'add', pageId: null }, 'Add page', async (id) => {
        // The new page inherits the selected page's dimensions server-side.
        const sourcePageId = store().activePageId;
        const { data } = await ArtWork.artworkControllerCreatePage({
          path: { artworkId: id },
          body: sourcePageId === null ? {} : { sourcePageId },
          throwOnError: true,
        });
        store().applyPageAdded(pageResponseToPage(artworkLayerSet, toCorePageResponse(data.data)));
        store().setPageHasThumbnail(data.data.id, !!data.data.thumbnail);
      }),
    [runExclusive],
  );

  const renamePage = useCallback(
    async (pageId: number, rawName: string) => {
      const name = normalizePageName(rawName);
      const previous = store().pageMeta.find((page) => page.id === pageId)?.name;
      if (name === null || previous === undefined || name === previous) return;
      store().applyPageRenamed(pageId, name); // optimistic
      const ok = await runExclusive({ type: 'rename', pageId }, 'Rename page', async (id) => {
        const { data } = await ArtWork.artworkControllerUpdatePage({
          path: { artworkId: id, pageId },
          body: { name },
          throwOnError: true,
        });
        store().applyPageRenamed(pageId, data.data.name);
      });
      if (!ok) store().applyPageRenamed(pageId, previous);
    },
    [runExclusive],
  );

  const duplicatePage = useCallback(
    async (pageId: number) =>
      checkPageLimit() &&
      runExclusive({ type: 'duplicate', pageId }, 'Duplicate page', async (id) => {
        const { data } = await ArtWork.artworkControllerDuplicatePage({
          path: { artworkId: id, pageId },
          throwOnError: true,
        });
        // The server inserts the copy right after its source page.
        store().applyPageAdded(
          pageResponseToPage(artworkLayerSet, toCorePageResponse(data.data)),
          pageId,
        );
        store().setPageHasThumbnail(data.data.id, !!data.data.thumbnail);
      }),
    [runExclusive],
  );

  const deletePage = useCallback(
    (pageId: number) =>
      runExclusive({ type: 'delete', pageId }, 'Delete page', async (id) => {
        await ArtWork.artworkControllerDeletePages({
          path: { artworkId: id },
          body: { ids: [pageId] },
          throwOnError: true,
        });
        store().applyPageDeleted(pageId);
      }),
    [runExclusive],
  );

  const reorderPages = useCallback(
    async (pageId: number, toIndex: number) => {
      const { pageMeta, pendingPageOp } = store();
      if (artworkId === null || (pendingPageOp !== null && pendingPageOp.type !== 'reorder'))
        return;
      const fromIndex = pageMeta.findIndex((page) => page.id === pageId);
      const next = movePage(pageMeta, fromIndex, toIndex);
      if (fromIndex === -1 || fromIndex === toIndex) return;
      if (pendingPageOp === null) confirmedOrderRef.current = pageMeta;
      store().applyPageOrder(next); // optimistic
      store().setPendingPageOp({ type: 'reorder', pageId: null });
      const seq = ++reorderSeqRef.current;
      try {
        const { data } = await ArtWork.artworkControllerReorderPages({
          path: { artworkId },
          body: { ids: next.map((page) => page.id) },
          throwOnError: true,
        });
        if (seq !== reorderSeqRef.current) {
          // A newer drag owns the UI order, but this one is now the server's — roll back to it.
          confirmedOrderRef.current = data.data;
          return;
        }
        store().applyPageOrder(data.data);
        confirmedOrderRef.current = null;
      } catch (error) {
        if (seq !== reorderSeqRef.current) return;
        if (confirmedOrderRef.current) store().applyPageOrder(confirmedOrderRef.current);
        confirmedOrderRef.current = null;
        toast.danger(apiErrorMessage(error, 'Reorder pages failed. Please try again.'));
      } finally {
        if (seq === reorderSeqRef.current) store().setPendingPageOp(null);
      }
    },
    [artworkId],
  );

  return useMemo(
    () => ({
      isAvailable: artworkId !== null,
      checkPageLimit,
      addPage,
      renamePage,
      duplicatePage,
      deletePage,
      reorderPages,
    }),
    [artworkId, addPage, renamePage, duplicatePage, deletePage, reorderPages],
  );
}

export type ArtworkPageOperations = ReturnType<typeof useArtworkPageOperations>;
