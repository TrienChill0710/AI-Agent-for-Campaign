/**
 * Artwork page slice — server-backed pages, composed into `useArtworkEditorStore`.
 *
 * - `pageMeta` (display order) is the only page field UI components subscribe to.
 * - `pageContents` holds INACTIVE pages' `layoutItems`; the active page lives in
 *   the store's top-level `layoutItems`/`nodes` (canvas code is page-agnostic).
 * - Page operations are server-first: `useArtworkPageOperations` calls the Page
 *   API and applies the response through the `apply*` mutators here. None of
 *   them create undo history; each page keeps its own undo stack
 *   ({@link pageUndoHistoryRegistry}), swapped on `switchPage`.
 *
 * See plan: plans/261020-2249-artwork-pages-api-integration/phase-02-normalized-page-store-and-load.md
 */

import type { StoreApi } from 'zustand';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import {
  neighbourPageId,
  toPageMeta,
  type ArtworkDocument,
  type ArtworkPageDocument,
  type ArtworkPageMeta,
} from '@makeit-pod/core/artwork/pages/artworkPages';
import { layoutItemsToNodes } from '@makeit-pod/core/artwork/model/scenegraphMigrate';
import type { SceneNode } from '@makeit-pod/core/artwork/model/scenegraph';
import { SELECTION_RESET, snapFrom } from '@/stores/artwork/artworkSnapshot';
import { pageUndoHistoryRegistry } from '@/stores/artwork/pageUndoHistoryRegistry';
import type { ArtworkEditorSnapshot } from '@makeit-pod/core/artwork/model/document';
import type { UndoRedoSlice } from '@/stores/middleware/withUndoRedo';

export type PageOperationType = 'add' | 'rename' | 'duplicate' | 'reorder' | 'delete';

/** The page request in flight (`pageId` null for `add`/`reorder`). */
export interface PendingPageOperation {
  type: PageOperationType;
  pageId: number | null;
}

export interface ArtworkPageSlice {
  pageMeta: ArtworkPageMeta[];
  activePageId: number | null;
  pageContents: Record<number, ArtworkLayoutItem[]>;
  /** Pages whose content changed since the last save — the save payload scope. */
  dirtyPageIds: number[];
  thumbnailPageIds: number[];
  failedThumbnailPageIds: number[];
  listingThumbnailPageId: number | null;
  pendingPageOp: PendingPageOperation | null;
  /** Load a whole document (server load / draft restore). Resets every page's undo history. */
  hydrateDocument: (doc: ArtworkDocument) => void;
  /** Switch the active page. Local only (no API, no history entry). */
  switchPage: (id: number) => void;
  /** Append a page returned by the API (add/duplicate) and switch to it. */
  /** Adds `page` right after `afterPageId` (the duplicate source), else at the end; then opens it. */
  applyPageAdded: (page: ArtworkPageDocument, afterPageId?: number) => void;
  applyPageRenamed: (id: number, name: string) => void;
  /** Replace the page order (optimistic reorder, its rollback, or the server response). */
  applyPageOrder: (pages: readonly ArtworkPageMeta[]) => void;
  /** Remove a page deleted on the server; switches to its neighbour first when it is active. */
  applyPageDeleted: (id: number) => void;
  markPageDirty: (id: number) => void;
  clearDirtyPages: (ids: readonly number[]) => void;
  setThumbnailPageIds: (ids: readonly number[]) => void;
  setPageHasThumbnail: (id: number, hasThumbnail: boolean) => void;
  markPageThumbnailFailed: (id: number) => void;
  setListingThumbnailPageId: (id: number | null) => void;
  setPendingPageOp: (op: PendingPageOperation | null) => void;
}

/** Minimal slice of `ArtworkEditorState` this slice's actions read/write. */
export interface PageSliceHostState extends ArtworkPageSlice, UndoRedoSlice<ArtworkEditorSnapshot> {
  layoutItems: ArtworkLayoutItem[];
  nodes: Record<string, SceneNode>;
  rootIds: string[];
  activeLayoutId: string;
  selectedLayoutIds: string[];
  commitCanvas: () => void;
  hydrate: (snapshot: ArtworkEditorSnapshot) => void;
}

function withoutKey<T>(record: Record<number, T>, key: number): Record<number, T> {
  if (!(key in record)) return record;
  const { [key]: _removed, ...rest } = record;
  return rest;
}

export function createArtworkPageSlice<TState extends PageSliceHostState>(
  set: StoreApi<TState>['setState'],
  get: StoreApi<TState>['getState'],
): ArtworkPageSlice {
  const setState = (patch: Partial<ArtworkPageSlice>) => set(patch as Partial<TState>);

  return {
    pageMeta: [],
    activePageId: null,
    pageContents: {},
    dirtyPageIds: [],
    thumbnailPageIds: [],
    failedThumbnailPageIds: [],
    listingThumbnailPageId: null,
    pendingPageOp: null,

    hydrateDocument: (doc) => {
      pageUndoHistoryRegistry.clear();
      const active = doc.pages.find((page) => page.id === doc.activePageId) ?? doc.pages[0] ?? null;
      const pageContents: Record<number, ArtworkLayoutItem[]> = {};
      for (const page of doc.pages) {
        if (page.id !== active?.id) pageContents[page.id] = page.layoutItems;
      }
      setState({
        pageMeta: toPageMeta(doc.pages),
        activePageId: active?.id ?? null,
        pageContents,
        dirtyPageIds: doc.dirtyPageIds ?? [],
        thumbnailPageIds: [],
        pendingPageOp: null,
      });
      if (active) {
        get().hydrate({
          layoutItems: active.layoutItems,
          activeLayoutId: '',
          selectedLayoutIds: [],
        });
      }
    },

    switchPage: (id) => {
      const { activePageId, pageMeta } = get();
      if (id === activePageId || !pageMeta.some((page) => page.id === id)) return;
      // Flush the pending debounced commit so the parked history is complete.
      get().commitCanvas();
      const current = get();
      if (current.activePageId !== null) {
        pageUndoHistoryRegistry.park(current.activePageId, current.exportHistory());
      }
      const targetItems = current.pageContents[id] ?? [];
      const pageContents = withoutKey({ ...current.pageContents }, id);
      if (current.activePageId !== null) pageContents[current.activePageId] = current.layoutItems;
      const derived = layoutItemsToNodes(targetItems);
      set({
        pageContents,
        activePageId: id,
        layoutItems: targetItems,
        nodes: derived.nodes,
        rootIds: derived.rootIds,
        activeLayoutId: '',
        selectedLayoutIds: [],
        ...SELECTION_RESET,
      } as unknown as Partial<TState>);
      // Restore the target page's own history (or start one). The pending
      // auto-commit then sees present === live state and records nothing.
      const snapshot = snapFrom(get());
      const parked = pageUndoHistoryRegistry.take(id);
      get().importHistory(
        parked ?? { baseline: snapshot, present: snapshot, past: [], future: [] },
      );
      // A parked `present` may equal the content without sharing its references;
      // re-point it (no history entry) so render-derived corrections amend it.
      if (parked) get().replacePresent(snapshot);
    },

    applyPageAdded: (page, afterPageId) => {
      const { pageMeta, pageContents } = get();
      const sourceIndex = pageMeta.findIndex((meta) => meta.id === afterPageId);
      const insertAt = sourceIndex === -1 ? pageMeta.length : sourceIndex + 1;
      const next = [...pageMeta];
      next.splice(insertAt, 0, { id: page.id, name: page.name, sortOrder: page.sortOrder });
      setState({
        // The server shifts the pages after the insert point — mirror it locally.
        pageMeta: next.map((meta, sortOrder) => ({ ...meta, sortOrder })),
        pageContents: { ...pageContents, [page.id]: page.layoutItems },
      });
      get().switchPage(page.id);
    },

    applyPageRenamed: (id, name) => {
      setState({
        pageMeta: get().pageMeta.map((page) => (page.id === id ? { ...page, name } : page)),
      });
    },

    applyPageOrder: (pages) => {
      setState({ pageMeta: toPageMeta(pages) });
    },

    applyPageDeleted: (id) => {
      const { pageMeta, activePageId } = get();
      if (!pageMeta.some((page) => page.id === id) || pageMeta.length <= 1) return;
      if (id === activePageId) {
        const nextId = neighbourPageId(pageMeta, id);
        if (nextId !== null) get().switchPage(nextId);
      }
      const current = get();
      pageUndoHistoryRegistry.drop(id);
      setState({
        pageMeta: current.pageMeta.filter((page) => page.id !== id),
        pageContents: withoutKey(current.pageContents, id),
        dirtyPageIds: current.dirtyPageIds.filter((pageId) => pageId !== id),
        thumbnailPageIds: current.thumbnailPageIds.filter((pageId) => pageId !== id),
        failedThumbnailPageIds: current.failedThumbnailPageIds.filter((pageId) => pageId !== id),
      });
    },

    markPageDirty: (id) => {
      const { dirtyPageIds } = get();
      if (!dirtyPageIds.includes(id)) setState({ dirtyPageIds: [...dirtyPageIds, id] });
    },

    clearDirtyPages: (ids) => {
      const cleared = new Set(ids);
      const { dirtyPageIds } = get();
      const next = dirtyPageIds.filter((id) => !cleared.has(id));
      if (next.length !== dirtyPageIds.length) setState({ dirtyPageIds: next });
    },

    setThumbnailPageIds: (ids) => setState({ thumbnailPageIds: [...ids] }),

    setPageHasThumbnail: (id, hasThumbnail) => {
      const { thumbnailPageIds, failedThumbnailPageIds } = get();
      const others = thumbnailPageIds.filter((pageId) => pageId !== id);
      setState({
        thumbnailPageIds: hasThumbnail ? [...others, id] : others,
        failedThumbnailPageIds: failedThumbnailPageIds.filter((pageId) => pageId !== id),
      });
    },

    markPageThumbnailFailed: (id) => {
      const { failedThumbnailPageIds } = get();
      if (!failedThumbnailPageIds.includes(id)) {
        setState({ failedThumbnailPageIds: [...failedThumbnailPageIds, id] });
      }
    },

    setListingThumbnailPageId: (listingThumbnailPageId) => setState({ listingThumbnailPageId }),

    setPendingPageOp: (pendingPageOp) => setState({ pendingPageOp }),
  };
}
