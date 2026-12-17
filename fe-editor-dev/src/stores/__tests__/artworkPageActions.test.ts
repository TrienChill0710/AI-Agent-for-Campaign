import { beforeEach, describe, expect, it } from 'vitest';
import { createDefaultArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/defaults';
import { pageDoc, seedPages } from '@/stores/artwork/__tests__/artworkPagesTestFixtures';
import { applyLayoutCorrection, useArtworkEditorStore } from '@/stores/artworkEditorStore';

const store = () => useArtworkEditorStore.getState();
const pageIds = () => store().pageMeta.map((page) => page.id);
const boardIds = () =>
  store()
    .layoutItems.filter((item) => !item.isCanvas)
    .map((item) => item.id);

/** Moves the active page's first board by `dx` and records it as one history entry. */
function editActiveBoard(dx: number): void {
  const [boardId] = boardIds();
  const board = store().layoutItems.find((item) => item.id === boardId);
  store().moveLayout(boardId, (board?.xCoordinate ?? 0) + dx, board?.yCoordinate ?? 0);
  store().commitCanvas();
}

const activeBoardX = () => store().layoutItems.find((item) => !item.isCanvas)?.xCoordinate;

beforeEach(() => {
  seedPages([1, 2, 3]);
});

describe('hydrateDocument', () => {
  it('loads every page meta, activates the first page and caches the others', () => {
    expect(pageIds()).toEqual([1, 2, 3]);
    expect(store().activePageId).toBe(1);
    expect(boardIds()).toEqual(['board-1']);
    expect(Object.keys(store().pageContents).map(Number)).toEqual([2, 3]);
    expect(store().dirtyPageIds).toEqual([]);
    expect(store().canUndo).toBe(false);
  });

  it('honours activePageId and dirtyPageIds (draft restore)', () => {
    store().hydrateDocument({
      pages: [pageDoc(1, 0), pageDoc(2, 1)],
      activePageId: 2,
      dirtyPageIds: [2],
    });
    expect(store().activePageId).toBe(2);
    expect(boardIds()).toEqual(['board-2']);
    expect(store().dirtyPageIds).toEqual([2]);
  });
});

describe('switchPage', () => {
  it('swaps the live layoutItems with the target page content and clears selection', () => {
    store().setSelectedLayoutIds(['board-1'], 'board-1');
    store().switchPage(2);
    expect(store().activePageId).toBe(2);
    expect(boardIds()).toEqual(['board-2']);
    expect(store().selectedLayoutIds).toEqual([]);
    expect(store().pageContents[1]?.some((item) => item.id === 'board-1')).toBe(true);
    expect(store().pageContents[2]).toBeUndefined();
  });

  it('is a no-op for the active page or an unknown id', () => {
    const before = store().layoutItems;
    store().switchPage(1);
    store().switchPage(99);
    expect(store().activePageId).toBe(1);
    expect(store().layoutItems).toBe(before);
  });

  it('does not mark any page dirty nor create history', () => {
    store().switchPage(2);
    store().commitCanvas();
    expect(store().dirtyPageIds).toEqual([]);
    expect(store().canUndo).toBe(false);
  });

  it('a render-derived correction right after a switch amends instead of recording an edit', () => {
    editActiveBoard(40); // page 1: one real edit → dirty, one history entry
    const pastBefore = store().past.length;
    store().switchPage(2);
    // Fresh page: a correction (e.g. text re-measure after mount) is not an edit.
    applyLayoutCorrection(() => store().moveLayout('board-2', 3, 0));
    store().commitCanvas();
    expect(store().canUndo).toBe(false);
    // Back to a page with a parked history: still amends, no new entry.
    store().switchPage(1);
    applyLayoutCorrection(() => store().moveLayout('board-1', 41, 0));
    store().commitCanvas();
    expect(store().past).toHaveLength(pastBefore);
    expect(store().dirtyPageIds).toEqual([1]);
  });

  it('keeps edits of a page across switches', () => {
    editActiveBoard(40);
    store().switchPage(2);
    store().switchPage(1);
    expect(activeBoardX()).toBe(40);
  });
});

describe('per-page undo history', () => {
  it('undo on page B never touches page A, and A keeps its own stack', () => {
    editActiveBoard(40); // page 1
    store().switchPage(2);
    expect(store().canUndo).toBe(false);
    editActiveBoard(10); // page 2
    store().undo();
    expect(activeBoardX()).toBe(0);
    expect(store().pageContents[1]?.find((item) => !item.isCanvas)?.xCoordinate).toBe(40);

    store().switchPage(1);
    expect(store().canUndo).toBe(true);
    store().undo();
    expect(activeBoardX()).toBe(0);
  });
});

describe('dirty tracking', () => {
  it('marks only the edited page dirty', () => {
    store().switchPage(2);
    editActiveBoard(5);
    expect(store().dirtyPageIds).toEqual([2]);
  });

  it('marks the page dirty on undo too', () => {
    editActiveBoard(5);
    store().clearDirtyPages([1]);
    store().undo();
    expect(store().dirtyPageIds).toEqual([1]);
  });

  it('clearDirtyPages removes only the given pages', () => {
    store().markPageDirty(1);
    store().markPageDirty(3);
    store().clearDirtyPages([1]);
    expect(store().dirtyPageIds).toEqual([3]);
  });
});

describe('server page mutators', () => {
  it('applyPageAdded appends at the end and switches to the new page', () => {
    store().applyPageAdded(pageDoc(9, 3, 'Page 4'));
    expect(pageIds()).toEqual([1, 2, 3, 9]);
    expect(store().activePageId).toBe(9);
    expect(boardIds()).toEqual(['board-9']);
    expect(store().dirtyPageIds).toEqual([]);
  });

  it('applyPageAdded inserts right after the given source page and switches to it', () => {
    store().applyPageAdded(pageDoc(9, 1, 'Page 1 (copy)'), 1);
    expect(pageIds()).toEqual([1, 9, 2, 3]);
    expect(store().pageMeta.map((page) => page.sortOrder)).toEqual([0, 1, 2, 3]);
    expect(store().activePageId).toBe(9);
    expect(boardIds()).toEqual(['board-9']);
  });

  it('applyPageRenamed changes only that meta entry and creates no history', () => {
    const otherMeta = store().pageMeta[1];
    store().applyPageRenamed(1, 'Front');
    expect(store().pageMeta[0].name).toBe('Front');
    expect(store().pageMeta[1]).toBe(otherMeta);
    expect(store().canUndo).toBe(false);
  });

  it('applyPageOrder replaces the order but keeps page contents', () => {
    const contents = store().pageContents;
    store().applyPageOrder([store().pageMeta[2], store().pageMeta[0], store().pageMeta[1]]);
    expect(pageIds()).toEqual([3, 1, 2]);
    expect(store().pageContents).toBe(contents);
  });

  it('applyPageDeleted on the active page switches to the next neighbour', () => {
    store().markPageDirty(1);
    store().applyPageDeleted(1);
    expect(pageIds()).toEqual([2, 3]);
    expect(store().activePageId).toBe(2);
    expect(store().dirtyPageIds).toEqual([]);
    expect(store().pageContents[1]).toBeUndefined();
  });

  it('applyPageDeleted on the last active page falls back to the previous one', () => {
    store().switchPage(3);
    store().applyPageDeleted(3);
    expect(store().activePageId).toBe(2);
  });

  it('applyPageDeleted never removes the only page', () => {
    seedPages([1]);
    store().applyPageDeleted(1);
    expect(pageIds()).toEqual([1]);
  });

  it('page operations never create undo history', () => {
    store().applyPageAdded(pageDoc(9, 3));
    store().switchPage(1);
    store().applyPageRenamed(2, 'X');
    store().applyPageOrder([...store().pageMeta].reverse());
    store().applyPageDeleted(3);
    expect(store().canUndo).toBe(false);
  });
});

describe('resizeArtworkCanvas — per page only', () => {
  it('resizes only the active page boards', () => {
    store().resizeArtworkCanvas(300, 200);
    expect(store().layoutItems.find((item) => !item.isCanvas)).toMatchObject({
      width: 300,
      height: 200,
    });
    expect(store().pageContents[2]?.[0]).toMatchObject({ width: 500, height: 500 });
  });
});

describe('history-wide purges reach inactive pages', () => {
  it('clearPatternImage rewrites inactive page contents', () => {
    const src = 'https://cdn.test/pattern.png';
    const text = createDefaultArtworkTextLayer({ x: 10, y: 10, zCoordinate: 1 });
    const patterned = pageDoc(2, 1);
    patterned.layoutItems = [
      {
        ...patterned.layoutItems[0],
        layers: [
          {
            ...text,
            id: 'txt',
            pattern: { ...text.pattern, enabled: true, style: 'custom', imageSrc: src },
          },
        ],
      },
    ];
    store().hydrateDocument({ pages: [pageDoc(1, 0), patterned] });
    expect(JSON.stringify(store().pageContents[2])).toContain(src);
    store().clearPatternImage(src);
    expect(JSON.stringify(store().pageContents[2])).not.toContain(src);
  });
});
