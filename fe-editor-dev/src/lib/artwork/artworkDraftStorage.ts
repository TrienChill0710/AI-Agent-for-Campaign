import {
  collectPageLayoutItems,
  type ArtworkDocument,
} from '@makeit-pod/core/artwork/pages/artworkPages';
import type { ArtworkEditorSnapshot } from '@makeit-pod/core/artwork/model/document';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import { createDraftStorage, type DraftRecord } from '@/lib/draftStorage';

/**
 * A draft holds the UNSAVED pages only (`dirtyPageIds` + their content).
 * Page names/order are server state (page ops save immediately), so they are
 * never restored from a draft. Keying and merging drafts is pure document
 * logic (`artworkContentKey`, `mergeDraftIntoDocument` in `core/artwork/pages`).
 */
export type ArtworkDraftRecord = DraftRecord<ArtworkDocument> & { dpi?: number };

/** Active page content as a snapshot (create payload / single-page reads). */
export function readArtworkSnapshot(): ArtworkEditorSnapshot {
  const s = useArtworkEditorStore.getState();
  return {
    layoutItems: s.layoutItems,
    activeLayoutId: s.activeLayoutId,
    selectedLayoutIds: s.selectedLayoutIds,
  };
}

/** Every page with its current content, plus the active page and the dirty set. */
export function readArtworkDocument(): Required<ArtworkDocument> {
  const s = useArtworkEditorStore.getState();
  const contents = new Map(collectPageLayoutItems(s).map((page) => [page.id, page.layoutItems]));
  return {
    pages: s.pageMeta.map((page) => ({ ...page, layoutItems: contents.get(page.id) ?? [] })),
    activePageId: s.activePageId,
    dirtyPageIds: s.dirtyPageIds,
  };
}

/** The draft payload: only the dirty pages' content. */
export function readDraftDocument(): Required<ArtworkDocument> {
  const doc = readArtworkDocument();
  const dirty = new Set(doc.dirtyPageIds);
  return { ...doc, pages: doc.pages.filter((page) => dirty.has(page.id)) };
}

const storage = createDraftStorage<ArtworkDocument, { dpi: number }>('makeit-artwork');

export const resolveDraftKey = storage.resolveDraftKey;
export const saveDraft = storage.saveDraft;
export const getDraft = storage.getDraft;
export const clearDraft = storage.clearDraft;
