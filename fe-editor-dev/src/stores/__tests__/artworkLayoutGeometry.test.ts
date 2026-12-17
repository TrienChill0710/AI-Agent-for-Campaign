import { describe, expect, it } from 'vitest';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import {
  computeAdjacentPosition,
  getBlockedDirections,
  LAYOUT_SNAP_THRESHOLD,
  rectsOverlap,
  snapDraggedRect,
} from '@/stores/artworkEditorStore';

/** A 500x500 board at the origin — the common fixture for geometry maths. */
const baseRect = { xCoordinate: 0, yCoordinate: 0, width: 500, height: 500 };
const EXPECTED_GAP = 250; // 500 * 0.5 (LAYOUT_GAP_RATIO), clamped to [120, 600]
const EXPECTED_OFFSET = 500 + EXPECTED_GAP;

function makeLayout(overrides: Partial<ArtworkLayoutItem> & { id: string }): ArtworkLayoutItem {
  return {
    name: overrides.id,
    xCoordinate: 0,
    yCoordinate: 0,
    width: 500,
    height: 500,
    zCoordinate: 1,
    hidden: false,
    locked: false,
    background: {
      mode: 'transparent',
      customColorHex: '#000000',
      customOpacity: 100,
      customMode: 'solid',
      customGradient: {
        start: { color: '#FFFFFF', opacity: 100 },
        end: { color: '#000000', opacity: 100 },
      },
    },
    ...overrides,
  };
}

// US-03B — new layout always lands one board-size + gap away from its source.
describe('computeAdjacentPosition (US-03B)', () => {
  it('places a right neighbour at x + width + gap, same y/size', () => {
    const next = computeAdjacentPosition(baseRect, 'right');
    expect(next).toEqual({ xCoordinate: EXPECTED_OFFSET, yCoordinate: 0, width: 500, height: 500 });
  });

  it('places a bottom neighbour at y + height + gap', () => {
    expect(computeAdjacentPosition(baseRect, 'bottom').yCoordinate).toBe(EXPECTED_OFFSET);
  });

  it('places a top neighbour above the source, allowing negative coordinates', () => {
    const next = computeAdjacentPosition(baseRect, 'top');
    expect(next.yCoordinate).toBe(-EXPECTED_OFFSET);
    expect(next.xCoordinate).toBe(0);
  });

  it('places a left neighbour to the left, allowing negative coordinates', () => {
    expect(computeAdjacentPosition(baseRect, 'left').xCoordinate).toBe(-EXPECTED_OFFSET);
  });

  it('honours a custom gap argument', () => {
    expect(computeAdjacentPosition(baseRect, 'right', 80).xCoordinate).toBe(580);
  });

  it('keeps source dimensions when they are non-square', () => {
    const next = computeAdjacentPosition(
      { xCoordinate: 10, yCoordinate: 20, width: 300, height: 200 },
      'bottom',
    );
    const gap = 125; // avg 250 * 0.5 = 125, clamped to [120, 600]
    expect(next).toEqual({ xCoordinate: 10, yCoordinate: 20 + 200 + gap, width: 300, height: 200 });
  });
});

// US-03B/F — collision maths underpinning blocked-direction dots and free-slot search.
describe('rectsOverlap (US-03B/F)', () => {
  it('returns true for clearly overlapping rects', () => {
    const a = { xCoordinate: 0, yCoordinate: 0, width: 100, height: 100 };
    const b = { xCoordinate: 50, yCoordinate: 50, width: 100, height: 100 };
    expect(rectsOverlap(a, b)).toBe(true);
  });

  it('treats touching edges as NOT overlapping (shared border is allowed)', () => {
    const a = { xCoordinate: 0, yCoordinate: 0, width: 100, height: 100 };
    const b = { xCoordinate: 100, yCoordinate: 0, width: 100, height: 100 };
    expect(rectsOverlap(a, b)).toBe(false);
  });

  it('detects a 1px overlap on the shared edge', () => {
    const a = { xCoordinate: 0, yCoordinate: 0, width: 100, height: 100 };
    const b = { xCoordinate: 99, yCoordinate: 0, width: 100, height: 100 };
    expect(rectsOverlap(a, b)).toBe(true);
  });

  it('returns false when rects are separated on the y-axis only', () => {
    const a = { xCoordinate: 0, yCoordinate: 0, width: 100, height: 100 };
    const b = { xCoordinate: 0, yCoordinate: 200, width: 100, height: 100 };
    expect(rectsOverlap(a, b)).toBe(false);
  });
});

// US-03B — the indicator dot must be disabled for a direction already occupied.
describe('getBlockedDirections (US-03B, open question #4)', () => {
  it('returns an empty set for a lone board', () => {
    const board = makeLayout({ id: 'a' });
    expect(getBlockedDirections(board, [board]).size).toBe(0);
  });

  it('blocks the right direction when a board sits in the proportional right slot', () => {
    const source = makeLayout({ id: 'a' });
    // Right slot of `source` is at x = 500 + 250 = 750 — drop a board there.
    const right = makeLayout({ id: 'b', xCoordinate: EXPECTED_OFFSET });
    const blocked = getBlockedDirections(source, [source, right]);
    expect(blocked.has('right')).toBe(true);
    expect(blocked.has('left')).toBe(false);
    expect(blocked.has('top')).toBe(false);
    expect(blocked.has('bottom')).toBe(false);
  });

  it('does not block a direction when the neighbour only touches the slot edge', () => {
    const source = makeLayout({ id: 'a' });
    // A board flush against the slot's far edge does not overlap the slot.
    const farRight = makeLayout({ id: 'b', xCoordinate: EXPECTED_OFFSET + 500 });
    expect(getBlockedDirections(source, [source, farRight]).has('right')).toBe(false);
  });

  it('can block multiple directions at once', () => {
    const source = makeLayout({ id: 'a' });
    const right = makeLayout({ id: 'b', xCoordinate: EXPECTED_OFFSET });
    const bottom = makeLayout({ id: 'c', yCoordinate: EXPECTED_OFFSET });
    const blocked = getBlockedDirections(source, [source, right, bottom]);
    expect(blocked.has('right')).toBe(true);
    expect(blocked.has('bottom')).toBe(true);
    expect(blocked.size).toBe(2);
  });
});

// US-03C — drag-snapping aligns a dragged board against its neighbours per axis.
describe('snapDraggedRect (US-03C)', () => {
  const neighbour = { xCoordinate: 0, yCoordinate: 0, width: 500, height: 500 };
  const slotAfter = 500 + EXPECTED_GAP;

  it('snaps a near-aligned leading edge onto the neighbour', () => {
    const dragged = { xCoordinate: 5, yCoordinate: 800, width: 500, height: 500 };
    // x is within threshold of neighbour.x (0); y is far from any target → stays.
    const snapped = snapDraggedRect(dragged, [neighbour]);
    expect(snapped.xCoordinate).toBe(0);
    expect(snapped.yCoordinate).toBe(800);
  });

  it('leaves an axis untouched when no target is within threshold', () => {
    const dragged = { xCoordinate: 999, yCoordinate: 999, width: 500, height: 500 };
    const snapped = snapDraggedRect(dragged, [neighbour]);
    expect(snapped).toEqual({ xCoordinate: 999, yCoordinate: 999 });
  });

  it('snaps to the gap-spaced slot just after the neighbour', () => {
    // Slot after neighbour with proportional gap = nEnd(500) + gap(250) = 750.
    const dragged = { xCoordinate: slotAfter + 3, yCoordinate: 0, width: 500, height: 500 };
    expect(snapDraggedRect(dragged, [neighbour]).xCoordinate).toBe(slotAfter);
  });

  it('exposes a snap threshold of 8px', () => {
    expect(LAYOUT_SNAP_THRESHOLD).toBe(8);
    const justOutside = { xCoordinate: 9, yCoordinate: 800, width: 500, height: 500 };
    // 9px from target 0 is beyond the 8px threshold → no snap.
    expect(snapDraggedRect(justOutside, [neighbour]).xCoordinate).toBe(9);
  });

  it('snaps when 7px away (just inside the threshold)', () => {
    const inside = { xCoordinate: 7, yCoordinate: 800, width: 500, height: 500 };
    expect(snapDraggedRect(inside, [neighbour]).xCoordinate).toBe(0);
  });

  it('does NOT snap at exactly 8px (threshold is exclusive: dist < threshold)', () => {
    const atBoundary = { xCoordinate: 8, yCoordinate: 800, width: 500, height: 500 };
    expect(snapDraggedRect(atBoundary, [neighbour]).xCoordinate).toBe(8);
  });
});
