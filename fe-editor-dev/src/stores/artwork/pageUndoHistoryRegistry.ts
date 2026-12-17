/**
 * Per-page undo/redo histories parked while their page is inactive.
 *
 * Kept OUTSIDE reactive store state on purpose: a parked history is never
 * rendered, and storing it in Zustand would notify every subscriber on each
 * page switch. The active page's history lives in the store's undo slice;
 * `switchPage` parks it here and restores the target page's one.
 */

import type { ArtworkEditorSnapshot } from '@makeit-pod/core/artwork/model/document';
import type { UndoRedoHistory } from '@/stores/middleware/withUndoRedo';

type PageHistory = UndoRedoHistory<ArtworkEditorSnapshot>;

const parked = new Map<number, PageHistory>();

export const pageUndoHistoryRegistry = {
  park(pageId: number, history: PageHistory): void {
    parked.set(pageId, history);
  },
  /** Removes and returns the parked history of `pageId` (undefined when it has none yet). */
  take(pageId: number): PageHistory | undefined {
    const history = parked.get(pageId);
    parked.delete(pageId);
    return history;
  },
  drop(pageId: number): void {
    parked.delete(pageId);
  },
  clear(): void {
    parked.clear();
  },
  /** Rewrites every parked history in place (history-wide purges such as clearPatternImage). */
  rewriteAll(transform: (history: PageHistory) => PageHistory): void {
    for (const [pageId, history] of parked) parked.set(pageId, transform(history));
  },
};
