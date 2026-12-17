import { beforeEach, describe, expect, it } from 'vitest';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { DEFAULT_LAYOUT_BACKGROUND } from '@makeit-pod/core/artwork/model/layoutDefaults';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';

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

const store = () => useArtworkEditorStore.getState();
const ids = () => store().layoutItems.map((l) => l.id);

/**
 * Seed via hydrate (anchors the undo baseline) then explicitly commit so the
 * seeded state is a discrete history entry — sidesteps the 100ms auto-commit
 * debounce that the production subscription relies on.
 */
function seedAndCommit(
  layoutItems: ArtworkLayoutItem[],
  activeLayoutId = layoutItems[0]?.id ?? '',
) {
  store().hydrate({ layoutItems, activeLayoutId, selectedLayoutIds: [activeLayoutId] });
  store().commitCanvas();
}

beforeEach(() => {
  seedAndCommit([
    layout({ id: 'a', name: 'Layout #1', xCoordinate: 0 }),
    layout({ id: 'b', name: 'Layout #2', xCoordinate: 1000 }),
    layout({ id: 'c', name: 'Layout #3', xCoordinate: 2000 }),
  ]);
});

// US-03G EC-01 (Critical) — deleting then undoing fully restores the board.
describe('delete + undo (US-03G EC-01)', () => {
  it('restores a deleted board and its position after undo', () => {
    store().deleteLayouts(['b']);
    store().commitCanvas();
    expect(ids()).toEqual(['a', 'c']);

    store().undo();
    expect(ids()).toEqual(['a', 'b', 'c']);
    expect(store().layoutItems.find((l) => l.id === 'b')?.xCoordinate).toBe(1000);
  });

  it('redo re-applies the deletion', () => {
    store().deleteLayouts(['b']);
    store().commitCanvas();
    store().undo();
    expect(ids()).toContain('b');

    store().redo();
    expect(ids()).toEqual(['a', 'c']);
  });

  it('toggles canUndo / canRedo flags across the history walk', () => {
    // Freshly hydrated+committed: present === baseline, so there is nothing to undo yet.
    expect(store().canUndo).toBe(false);
    expect(store().canRedo).toBe(false);

    store().deleteLayouts(['c']);
    store().commitCanvas();
    // Present now differs from baseline → undo becomes available, redo not yet.
    expect(store().canUndo).toBe(true);
    expect(store().canRedo).toBe(false);

    store().undo();
    expect(store().canRedo).toBe(true);
  });
});

// US-03H — arrange is undoable as a single history entry.
describe('arrange + undo (US-03H)', () => {
  it('restores original positions after undoing an arrange', () => {
    const before = store().layoutItems.map((l) => ({
      id: l.id,
      x: l.xCoordinate,
      y: l.yCoordinate,
    }));
    store().arrangeLayouts(['a', 'b', 'c'], 'grid');
    store().commitCanvas();

    store().undo();
    const after = store().layoutItems.map((l) => ({
      id: l.id,
      x: l.xCoordinate,
      y: l.yCoordinate,
    }));
    expect(after).toEqual(before);
  });
});

// US-03F — duplicate is undoable, removing the clones.
describe('duplicate + undo (US-03F)', () => {
  it('removes the duplicated board after undo', () => {
    store().duplicateLayouts(['a']);
    store().commitCanvas();
    expect(store().layoutItems.length).toBe(4);

    store().undo();
    expect(store().layoutItems.length).toBe(3);
    expect(ids()).toEqual(['a', 'b', 'c']);
  });
});
