import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { sourceSizeKey, type SourceSize } from '@makeit-pod/core/artwork/commands/sourceSizes';
import { createDefaultArtworkImageLayer } from '@makeit-pod/core/artwork/layers/image/defaults';
import type { ArtworkImageLayer } from '@makeit-pod/core/artwork/layers/image/schema';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { layout } from '@/stores/artwork/__tests__/artworkPagesTestFixtures';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';

const SRC = 'https://cdn.test/media/photo.png';
const sizes = new Map<string, SourceSize>([
  [sourceSizeKey({ kind: 'image', src: SRC }), { width: 640, height: 480 }],
]);

const store = () => useArtworkEditorStore.getState();

function boardWithImage(id: number): ArtworkLayoutItem {
  return layout({
    id: `board-${id}`,
    layers: [
      {
        ...createDefaultArtworkImageLayer({ x: 0, y: 0, zCoordinate: 0, src: SRC }),
        id: `image-${id}`,
      },
    ],
  });
}

const imageOf = (layoutItems: ArtworkLayoutItem[] | undefined) =>
  layoutItems?.[0]?.layers?.[0] as ArtworkImageLayer | undefined;

beforeEach(() => {
  vi.useFakeTimers();
  store().hydrateDocument({
    pages: [1, 2].map((id, index) => ({
      id,
      name: `Page ${index + 1}`,
      sortOrder: index,
      layoutItems: [boardWithImage(id)],
    })),
  });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('applySourceSizes', () => {
  it('writes the sizes into every page without an undo step or a dirty page', () => {
    store().applySourceSizes(sizes);
    vi.runAllTimers();

    expect(imageOf(store().layoutItems)).toMatchObject({ naturalWidth: 640, naturalHeight: 480 });
    expect(imageOf(store().pageContents[2])).toMatchObject({ naturalWidth: 640 });
    expect(store().canUndo).toBe(false);
    expect(store().dirtyPageIds).toEqual([]);
  });

  it('keeps the sizes when an earlier edit is undone', () => {
    store().moveLayout('board-1', 40, 0);
    store().commitCanvas();
    store().applySourceSizes(sizes);
    vi.runAllTimers();

    store().undo();

    expect(store().layoutItems[0]?.xCoordinate).toBe(0);
    expect(imageOf(store().layoutItems)).toMatchObject({ naturalWidth: 640, naturalHeight: 480 });
  });
});
