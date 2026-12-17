import { beforeEach, describe, expect, it } from 'vitest';
import type {
  ArtworkLayoutItem,
  ArtworkPersistedLayer,
} from '@makeit-pod/core/artwork/model/layout';
import { DEFAULT_LAYOUT_BACKGROUND } from '@makeit-pod/core/artwork/model/layoutDefaults';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';

/** A throwaway layer object — we only care about its identity, not its shape. */
function fakeLayer(id: string): ArtworkPersistedLayer {
  return { id, type: 'TEXT', content: { text: id } } as unknown as ArtworkPersistedLayer;
}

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
const byId = (id: string) => store().layoutItems.find((l) => l.id === id);

function seed(layoutItems: ArtworkLayoutItem[], activeLayoutId = layoutItems[0]?.id ?? '') {
  store().hydrate({ layoutItems, activeLayoutId, selectedLayoutIds: [activeLayoutId] });
}

beforeEach(() => {
  seed([layout({ id: 'layout-1', name: 'Layout #1' })]);
});

// US-03F — duplicate must DEEP-copy layers so editing the clone never mutates the source.
describe('duplicateLayouts deep-copies layers (US-03F)', () => {
  it('does not share the layers array reference between source and clone', () => {
    const sharedLayer = fakeLayer('text-1');
    seed([layout({ id: 'a', name: 'A', layers: [sharedLayer] })]);

    const [cloneId] = store().duplicateLayouts(['a']);
    const source = byId('a');
    const clone = byId(cloneId);

    expect(clone?.layers).toBeDefined();
    // The clone must own a distinct array (mutating one must not affect the other).
    expect(clone?.layers).not.toBe(source?.layers);
  });

  it('does not share individual layer object references', () => {
    seed([layout({ id: 'a', name: 'A', layers: [fakeLayer('text-1')] })]);

    const [cloneId] = store().duplicateLayouts(['a']);
    const sourceLayer = byId('a')?.layers?.[0];
    const cloneLayer = byId(cloneId)?.layers?.[0];

    expect(cloneLayer).not.toBe(sourceLayer);
  });
});

// Immutability — actions must not mutate prior state in place, or undo snapshots corrupt.
describe('actions do not mutate prior state (undo-safety)', () => {
  it('arrangeLayouts produces new layout objects rather than mutating in place', () => {
    seed([
      layout({ id: 'a', xCoordinate: 0, yCoordinate: 0 }),
      layout({ id: 'b', xCoordinate: 1000, yCoordinate: 0 }),
    ]);
    const before = store().layoutItems;
    const beforeA = before.find((l) => l.id === 'a');
    const snapshotX = beforeA?.xCoordinate;

    store().arrangeLayouts(['a', 'b'], 'vertical');

    // The original object reference must be untouched (new object created instead).
    expect(beforeA?.xCoordinate).toBe(snapshotX);
    expect(store().layoutItems).not.toBe(before);
    expect(byId('a')).not.toBe(beforeA);
  });

  it('setLayoutBackground does not mutate the previous background object', () => {
    seed([layout({ id: 'a' })]);
    const beforeBg = byId('a')?.background;

    store().setLayoutBackground('a', { mode: 'black' });

    expect(beforeBg?.mode).toBe('transparent'); // original untouched
    expect(byId('a')?.background.mode).toBe('black');
    expect(byId('a')?.background).not.toBe(beforeBg);
  });

  it('resizeArtworkCanvas does not mutate prior layout objects', () => {
    seed([layout({ id: 'a', width: 500, height: 500 })]);
    const beforeA = byId('a');

    store().resizeArtworkCanvas(800, 600);

    expect(beforeA?.width).toBe(500); // original untouched
    expect(byId('a')?.width).toBe(800);
  });
});
