import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  LAYOUT_PASTE_SIZE_MISMATCH_TOAST,
  MAX_ARTWORK_LAYOUTS,
  MAX_LAYOUT_CREATED_TOAST,
} from '@/constants/artworkEditor.constants';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { DEFAULT_LAYOUT_BACKGROUND } from '@makeit-pod/core/artwork/model/layoutDefaults';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';

const toastWarn = vi.fn();
const toastDanger = vi.fn();
vi.mock('@/components/system/Toast/Toast', () => ({
  default: {
    warn: (...a: unknown[]) => toastWarn(...a),
    danger: (...a: unknown[]) => toastDanger(...a),
  },
}));

/** Build a board fixture. Names default to the id; positions form a tidy row unless overridden. */
function layout(overrides: Partial<ArtworkLayoutItem> & { id: string }): ArtworkLayoutItem {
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

/** Seed the store with a known set of boards and treat it as the undo baseline. */
function seed(layoutItems: ArtworkLayoutItem[], activeLayoutId = layoutItems[0]?.id ?? '') {
  useArtworkEditorStore.getState().hydrate({
    layoutItems,
    activeLayoutId,
    selectedLayoutIds: activeLayoutId ? [activeLayoutId] : [],
  });
}

const store = () => useArtworkEditorStore.getState();
const byId = (id: string | null) => (id ? store().layoutItems.find((l) => l.id === id) : undefined);

beforeEach(() => {
  toastWarn.mockReset();
  toastDanger.mockReset();
  seed([layout({ id: 'layout-1', name: 'Layout #1', zCoordinate: 1 })]);
});

// US-03B — creating a layout adds a focused neighbour at the gap offset.
describe('addLayout (US-03B)', () => {
  it('adds a board to the right of the source by default and focuses it', () => {
    const newId = store().addLayout('layout-1', 'right');
    expect(store().layoutItems).toHaveLength(2);
    const added = byId(newId);
    expect(added?.xCoordinate).toBe(750); // 0 + 500 + 250 (500 * 0.5)
    expect(store().activeLayoutId).toBe(newId);
    expect(store().selectedLayoutIds).toEqual([newId]);
  });

  it('auto-increments the "Layout #N" name from the highest existing number', () => {
    seed([
      layout({ id: 'a', name: 'Layout #1' }),
      layout({ id: 'b', name: 'Layout #5', xCoordinate: 1000 }),
    ]);
    const newId = store().addLayout('a', 'right');
    expect(byId(newId)?.name).toBe('Layout #6');
  });

  it('falls back to a free direction when the requested one is blocked', () => {
    // Occupy the right slot of layout-1 so 'right' is blocked → falls back per priority.
    seed([
      layout({ id: 'layout-1', name: 'Layout #1' }),
      layout({ id: 'right', name: 'Layout #2', xCoordinate: 750 }),
    ]);
    const newId = store().addLayout('layout-1', 'right');
    const added = byId(newId);
    // right is taken; next priority is 'bottom' → y offset, x unchanged.
    expect(added?.xCoordinate).toBe(0);
    expect(added?.yCoordinate).toBe(750);
  });
});

// US-03H — arrange reflows the selected boards with an 80px gap.
describe('arrangeLayouts (US-03H)', () => {
  it('arranges horizontally with a proportional gap, aligning to the average Y', () => {
    seed([
      layout({ id: 'a', xCoordinate: 0, yCoordinate: 100 }),
      layout({ id: 'b', xCoordinate: 1000, yCoordinate: 300 }),
    ]);
    store().arrangeLayouts(['a', 'b'], 'horizontal');
    const a = byId('a');
    const b = byId('b');
    const gap = 250; // 500 * 0.5
    expect(a?.xCoordinate).toBe(0);
    expect(b?.xCoordinate).toBe(500 + gap);
    expect(a?.yCoordinate).toBe(200); // avg(100, 300)
    expect(b?.yCoordinate).toBe(200);
  });

  it('arranges vertically with a proportional gap, aligning to the average X', () => {
    seed([
      layout({ id: 'a', xCoordinate: 100, yCoordinate: 0 }),
      layout({ id: 'b', xCoordinate: 300, yCoordinate: 1000 }),
    ]);
    store().arrangeLayouts(['a', 'b'], 'vertical');
    const gap = 250; // 500 * 0.5
    expect(byId('a')?.yCoordinate).toBe(0);
    expect(byId('b')?.yCoordinate).toBe(500 + gap);
    expect(byId('a')?.xCoordinate).toBe(200);
    expect(byId('b')?.xCoordinate).toBe(200);
  });

  it('arranges as a square-ish grid: 4 boards => 2 columns x 2 rows', () => {
    seed([
      layout({ id: 'a', xCoordinate: 0, yCoordinate: 0 }),
      layout({ id: 'b', xCoordinate: 50, yCoordinate: 10 }),
      layout({ id: 'c', xCoordinate: 20, yCoordinate: 60 }),
      layout({ id: 'd', xCoordinate: 70, yCoordinate: 80 }),
    ]);
    store().arrangeLayouts(['a', 'b', 'c', 'd'], 'grid');
    const gap = 250; // 500 * 0.5
    const cell = 500 + gap;
    const positions = ['a', 'b', 'c', 'd'].map((id) => {
      const l = byId(id);
      return `${l?.xCoordinate},${l?.yCoordinate}`;
    });
    expect(positions).toEqual(['0,0', `${cell},0`, `0,${cell}`, `${cell},${cell}`]);
  });

  it('grid with 5 boards => 3 columns x 2 rows (ceil(sqrt(5)) = 3)', () => {
    const ids = ['a', 'b', 'c', 'd', 'e'];
    seed(ids.map((id, i) => layout({ id, xCoordinate: i, yCoordinate: 0 })));
    store().arrangeLayouts(ids, 'grid');
    const cols = new Set(ids.map((id) => byId(id)?.xCoordinate));
    const rows = new Set(ids.map((id) => byId(id)?.yCoordinate));
    expect(cols.size).toBe(3); // 3 distinct columns
    expect(rows.size).toBe(2); // 2 distinct rows
  });

  it('grid with 7 boards => 3 columns x 3 rows (last row half-full)', () => {
    // ceil(sqrt(7)) = 3 columns; ceil(7/3) = 3 rows. Row 3 holds only 1 board.
    const ids = ['a', 'b', 'c', 'd', 'e', 'f', 'g'];
    seed(ids.map((id, i) => layout({ id, xCoordinate: i, yCoordinate: 0 })));
    store().arrangeLayouts(ids, 'grid');
    expect(new Set(ids.map((id) => byId(id)?.xCoordinate)).size).toBe(3);
    expect(new Set(ids.map((id) => byId(id)?.yCoordinate)).size).toBe(3);
  });

  it('grid with 8 boards => 3 columns x 3 rows', () => {
    const ids = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
    seed(ids.map((id, i) => layout({ id, xCoordinate: i, yCoordinate: 0 })));
    store().arrangeLayouts(ids, 'grid');
    expect(new Set(ids.map((id) => byId(id)?.xCoordinate)).size).toBe(3);
    expect(new Set(ids.map((id) => byId(id)?.yCoordinate)).size).toBe(3);
  });

  it('grid sizes columns/rows to the largest board in each track', () => {
    // 2 columns. Column 0 has a wide board (700), so column 1 starts at 700 + gap.
    seed([
      layout({ id: 'a', xCoordinate: 0, yCoordinate: 0, width: 700 }),
      layout({ id: 'b', xCoordinate: 10, yCoordinate: 0, width: 500 }),
      layout({ id: 'c', xCoordinate: 0, yCoordinate: 10, width: 500 }),
    ]);
    store().arrangeLayouts(['a', 'b', 'c'], 'grid');
    const gap = 266.6666666666667; // avg (600+500+500)/3 *0.5
    // a => col0 (x=0), b => col1 (x = 700 + gap), c => row1 col0 (x=0).
    expect(byId('a')?.xCoordinate).toBe(0);
    expect(byId('b')?.xCoordinate).toBe(700 + gap);
    expect(byId('c')?.xCoordinate).toBe(0);
  });

  it('is a no-op when fewer than 2 boards are selected', () => {
    seed([layout({ id: 'a', xCoordinate: 123, yCoordinate: 456 })]);
    store().arrangeLayouts(['a'], 'horizontal');
    expect(byId('a')?.xCoordinate).toBe(123);
    expect(byId('a')?.yCoordinate).toBe(456);
  });
});

// US-03F — duplicate deep-copies boards, increments names, and avoids collisions.
describe('duplicateLayouts (US-03F)', () => {
  it('appends a "(Copy)" suffix and offsets the clone clear of the source', () => {
    const [newId] = store().duplicateLayouts(['layout-1']);
    expect(store().layoutItems).toHaveLength(2);
    const clone = byId(newId);
    expect(clone?.name).toBe('Layout #1 (Copy)');
    expect(clone?.id).not.toBe('layout-1');
    // Offset must clear the original board (no overlap).
    expect(clone?.xCoordinate).toBeGreaterThanOrEqual(750);
  });

  it('escalates the suffix when "(Copy)" already exists', () => {
    seed([
      layout({ id: 'a', name: 'Banner' }),
      layout({ id: 'b', name: 'Banner (Copy)', xCoordinate: 1000 }),
    ]);
    const [newId] = store().duplicateLayouts(['a']);
    expect(byId(newId)?.name).toBe('Banner (Copy) (1)');
  });

  it('escalates the numeric suffix across multiple existing copies', () => {
    seed([
      layout({ id: 'a', name: 'Banner' }),
      layout({ id: 'b', name: 'Banner (Copy)', xCoordinate: 1000 }),
      layout({ id: 'c', name: 'Banner (Copy) (1)', xCoordinate: 2000 }),
    ]);
    const [newId] = store().duplicateLayouts(['a']);
    expect(byId(newId)?.name).toBe('Banner (Copy) (2)');
  });

  it('numbers a copy of a copy instead of nesting "(Copy) (Copy)"', () => {
    seed([
      layout({ id: 'a', name: 'Layout #1' }),
      layout({ id: 'b', name: 'Layout #1 (Copy)', xCoordinate: 1000 }),
    ]);
    const [newId] = store().duplicateLayouts(['b']);
    expect(byId(newId)?.name).toBe('Layout #1 (Copy) (1)');
  });

  it('keeps names bounded when duplicating the newest copy repeatedly (Ctrl+D chain)', () => {
    let sourceId = 'layout-1';
    const names: string[] = [];
    for (let i = 0; i < 28; i += 1) {
      const [newId] = store().duplicateLayouts([sourceId]);
      names.push(byId(newId)?.name ?? '');
      sourceId = newId;
    }
    expect(names.slice(0, 3)).toEqual([
      'Layout #1 (Copy)',
      'Layout #1 (Copy) (1)',
      'Layout #1 (Copy) (2)',
    ]);
    expect(names.at(-1)).toBe('Layout #1 (Copy) (27)');
    expect(names.every((name) => !name.includes('(Copy) (Copy)'))).toBe(true);
  });

  it('gives each clone a distinct name when duplicating two boards at once', () => {
    seed([layout({ id: 'a', name: 'Card' }), layout({ id: 'b', name: 'Card', xCoordinate: 1000 })]);
    const ids = store().duplicateLayouts(['a', 'b']);
    const names = ids.map((id) => byId(id)?.name);
    expect(new Set(names).size).toBe(2); // no collision between the two clones
  });

  it('preserves locked and hidden state on the clone', () => {
    seed([layout({ id: 'a', name: 'A', locked: true, hidden: true })]);
    const [newId] = store().duplicateLayouts(['a']);
    expect(byId(newId)?.locked).toBe(true);
    expect(byId(newId)?.hidden).toBe(true);
  });

  it('focuses the clone(s) after duplicating', () => {
    const ids = store().duplicateLayouts(['layout-1']);
    expect(store().selectedLayoutIds).toEqual(ids);
    expect(store().activeLayoutId).toBe(ids[ids.length - 1]);
  });
});

// US-03G — delete protects the minimum-one-layout invariant.
describe('deleteLayouts (US-03G)', () => {
  it('refuses to delete the only remaining board', () => {
    const result = store().deleteLayouts(['layout-1']);
    expect(result).toBeNull();
    expect(store().layoutItems).toHaveLength(1);
  });

  it('deletes a board when more than one exists', () => {
    seed([layout({ id: 'a' }), layout({ id: 'b', xCoordinate: 1000 })]);
    store().deleteLayouts(['b']);
    expect(store().layoutItems.map((l) => l.id)).toEqual(['a']);
  });

  it('keeps the first board when asked to delete every board (AC-01 multi)', () => {
    seed([
      layout({ id: 'a', name: 'Layout #1' }),
      layout({ id: 'b', name: 'Layout #2', xCoordinate: 1000 }),
      layout({ id: 'c', name: 'Layout #3', xCoordinate: 2000 }),
    ]);
    store().deleteLayouts(['a', 'b', 'c']);
    expect(store().layoutItems.map((l) => l.id)).toEqual(['a']);
  });

  it('moves focus to the left-hand neighbour after deleting the active board (AC-05)', () => {
    seed(
      [
        layout({ id: 'a', xCoordinate: 0 }),
        layout({ id: 'b', xCoordinate: 1000 }),
        layout({ id: 'c', xCoordinate: 2000 }),
      ],
      'b',
    );
    store().deleteLayouts(['b']);
    expect(store().activeLayoutId).toBe('a'); // index-1 of the deleted board
  });

  it('falls back to the right-hand neighbour when deleting the first board (AC-05)', () => {
    seed(
      [
        layout({ id: 'a', xCoordinate: 0 }),
        layout({ id: 'b', xCoordinate: 1000 }),
        layout({ id: 'c', xCoordinate: 2000 }),
      ],
      'a',
    );
    store().deleteLayouts(['a']);
    // No left neighbour exists → focus the first remaining board.
    expect(store().activeLayoutId).toBe('b');
  });

  it('keeps focus on a surviving board when a non-active board is deleted', () => {
    seed(
      [
        layout({ id: 'a', xCoordinate: 0 }),
        layout({ id: 'b', xCoordinate: 1000 }),
        layout({ id: 'c', xCoordinate: 2000 }),
      ],
      'c',
    );
    store().deleteLayouts(['a']);
    expect(store().activeLayoutId).toBe('c'); // active board untouched
  });
});

// US-03D — rename trims and rejects blank input.
describe('renameLayout (US-03D)', () => {
  it('trims surrounding whitespace before saving', () => {
    store().renameLayout('layout-1', '  My Board  ');
    expect(byId('layout-1')?.name).toBe('My Board');
  });

  it('keeps the old name when the new name is blank', () => {
    store().renameLayout('layout-1', '   ');
    expect(byId('layout-1')?.name).toBe('Layout #1');
  });
});

// US-03I — resize updates every board's dimensions and clamps to >= 1px.
describe('resizeArtworkCanvas (US-03I)', () => {
  it('resizes every board while preserving position', () => {
    seed([
      layout({ id: 'a', xCoordinate: 10, yCoordinate: 20 }),
      layout({ id: 'b', xCoordinate: 1000, yCoordinate: 0 }),
    ]);
    store().resizeArtworkCanvas(800, 600);
    expect(byId('a')).toMatchObject({ width: 800, height: 600, xCoordinate: 10, yCoordinate: 20 });
    expect(byId('b')).toMatchObject({ width: 800, height: 600, xCoordinate: 1000 });
  });

  it('clamps non-positive dimensions to a minimum of 1px (OOM guard)', () => {
    store().resizeArtworkCanvas(0, -50);
    expect(byId('layout-1')).toMatchObject({ width: 1, height: 1 });
  });

  it('rounds fractional dimensions', () => {
    store().resizeArtworkCanvas(799.6, 600.4);
    expect(byId('layout-1')).toMatchObject({ width: 800, height: 600 });
  });

  it('is a reference-stable no-op when the rounded size is unchanged', () => {
    store().resizeArtworkCanvas(800, 600);
    const itemsBefore = store().layoutItems;
    store().resizeArtworkCanvas(800, 600);
    store().resizeArtworkCanvas(799.6, 600.4);
    expect(store().layoutItems).toBe(itemsBefore);
  });

  it('ignores non-finite dimensions', () => {
    const itemsBefore = store().layoutItems;
    store().resizeArtworkCanvas(Number.NaN, 600);
    store().resizeArtworkCanvas(800, Number.POSITIVE_INFINITY);
    expect(byId('layout-1')).toMatchObject({ width: 500, height: 500 });
    expect(store().layoutItems).toBe(itemsBefore);
  });

  // GAP vs doc: US-03I mentions an OOM guard for "extreme dimensions", but the
  // store only clamps the lower bound (>= 1px) — there is NO upper clamp.
  // This test documents the ACTUAL behaviour so the gap is visible, not hidden.
  it('does NOT clamp an extreme upper dimension (no OOM guard in store)', () => {
    store().resizeArtworkCanvas(1_000_000, 1_000_000);
    expect(byId('layout-1')).toMatchObject({ width: 1_000_000, height: 1_000_000 });
  });
});

// Layout cap — everything that CREATES boards (add/duplicate/paste) goes through
// assertCanAddBoards, so the guard lives in exactly one place. The virtual canvas
// layout does not count towards the cap.
describe(`max ${MAX_ARTWORK_LAYOUTS} layout cap`, () => {
  it('addLayout returns null and toasts when the cap is reached', () => {
    seed(
      Array.from({ length: MAX_ARTWORK_LAYOUTS }, (_, i) =>
        layout({ id: `board-${i}`, xCoordinate: i * 1000 }),
      ),
    );
    const before = store().layoutItems.length;

    const newId = store().addLayout('board-0', 'right');

    expect(newId).toBeNull();
    expect(toastWarn).toHaveBeenCalledWith(MAX_LAYOUT_CREATED_TOAST);
    expect(store().layoutItems).toHaveLength(before);
  });

  it('duplicateLayouts returns [] and toasts when the copies would exceed the cap', () => {
    seed(
      Array.from({ length: MAX_ARTWORK_LAYOUTS }, (_, i) =>
        layout({ id: `board-${i}`, xCoordinate: i * 1000 }),
      ),
    );
    const before = store().layoutItems.length;

    const ids = store().duplicateLayouts(['board-0', 'board-1']);

    expect(ids).toEqual([]);
    expect(toastWarn).toHaveBeenCalledWith(MAX_LAYOUT_CREATED_TOAST);
    expect(store().layoutItems).toHaveLength(before);
  });

  it('pasteLayouts returns [] and toasts when the paste would exceed the cap', () => {
    seed(
      Array.from({ length: MAX_ARTWORK_LAYOUTS }, (_, i) =>
        layout({ id: `board-${i}`, xCoordinate: i * 1000 }),
      ),
    );
    const before = store().layoutItems.length;
    store().copyLayouts(['board-0']);

    const ids = store().pasteLayouts();

    expect(ids).toEqual([]);
    expect(toastWarn).toHaveBeenCalledWith(MAX_LAYOUT_CREATED_TOAST);
    expect(store().layoutItems).toHaveLength(before);
  });

  it('still creates at one below the cap', () => {
    seed(
      Array.from({ length: MAX_ARTWORK_LAYOUTS - 1 }, (_, i) =>
        layout({ id: `board-${i}`, xCoordinate: i * 1000 }),
      ),
    );

    const newId = store().addLayout('board-0', 'right');

    expect(newId).not.toBeNull();
    expect(store().layoutItems).toHaveLength(MAX_ARTWORK_LAYOUTS);
    expect(toastWarn).not.toHaveBeenCalled();
  });
});

// Size is per page — pasting a layout copied from a page of another size must not
// leave the target page with two layout sizes.
describe('pasteLayouts page-size guard', () => {
  it('blocks pasting a 2700×1050 layout into a 500×500 page and shows an error toast', () => {
    seed([layout({ id: 'wide', width: 2700, height: 1050 })]);
    store().copyLayouts(['wide']);
    // Switch to another page (500×500) — the layout clipboard survives.
    seed([layout({ id: 'square' })]);

    const ids = store().pasteLayouts();

    expect(ids).toEqual([]);
    expect(toastDanger).toHaveBeenCalledWith(LAYOUT_PASTE_SIZE_MISMATCH_TOAST);
    expect(store().layoutItems.map((l) => [l.width, l.height])).toEqual([[500, 500]]);
  });

  it('still pastes a layout whose size matches the target page', () => {
    seed([layout({ id: 'a' })]);
    store().copyLayouts(['a']);
    seed([layout({ id: 'b' })]);

    const ids = store().pasteLayouts();

    expect(ids).toHaveLength(1);
    expect(toastDanger).not.toHaveBeenCalled();
    expect(store().layoutItems).toHaveLength(2);
  });
});
