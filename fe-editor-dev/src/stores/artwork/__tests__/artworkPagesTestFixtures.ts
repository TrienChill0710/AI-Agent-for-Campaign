/**
 * Shared test fixtures for the Pages feature — board layout builder plus
 * helpers that seed the store with server-shaped pages. Used by the store-level
 * page tests and the Pages menu component tests (DRY).
 */

import type { ArtworkPageDocument } from '@makeit-pod/core/artwork/pages/artworkPages';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { DEFAULT_LAYOUT_BACKGROUND } from '@makeit-pod/core/artwork/model/layoutDefaults';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';

/** Builds a minimal non-canvas board layout item; only `id` is required. */
export function layout(overrides: Partial<ArtworkLayoutItem> & { id: string }): ArtworkLayoutItem {
  return {
    name: overrides.id,
    xCoordinate: 0,
    yCoordinate: 0,
    width: 500,
    height: 500,
    zCoordinate: 1,
    hidden: false,
    locked: false,
    background: { ...DEFAULT_LAYOUT_BACKGROUND },
    ...overrides,
  };
}

/** A server page `id` with one board `board-<id>` (sortOrder = position). */
export function pageDoc(
  id: number,
  index: number,
  name = `Page ${index + 1}`,
): ArtworkPageDocument {
  return {
    id,
    name,
    sortOrder: index,
    layoutItems: [layout({ id: `board-${id}`, name: 'Layout #1' })],
  };
}

/** Seeds a document with pages `ids` (first one active); resets every undo stack. */
export function seedPages(ids: readonly number[] = [1]): void {
  useArtworkEditorStore.getState().hydrateDocument({
    pages: ids.map((id, index) => pageDoc(id, index)),
  });
}

/** Seeds a single-page document ("Page 1", id 1, board `layout-1`). */
export function seedSinglePage(): void {
  useArtworkEditorStore.getState().hydrateDocument({
    pages: [
      {
        id: 1,
        name: 'Page 1',
        sortOrder: 0,
        layoutItems: [layout({ id: 'layout-1', name: 'Layout #1' })],
      },
    ],
  });
}
