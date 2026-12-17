import { describe, expect, it } from 'vitest';
import type { SelectableArtworkLayer } from '@makeit-pod/core/artwork/layers/types';
import type { ArtworkObjectLayer } from '@makeit-pod/core/artwork/layers/object/schema';
import {
  isNestedChildHovered,
  marqueeHitKeyInSubtree,
  textThumbnailSupportsBoxChrome,
} from '@/components/artwork/editor/layers/object/ArtworkObjectCanvasItem';

function layer(overrides: Record<string, unknown> = {}): SelectableArtworkLayer {
  return { id: 't1', ...overrides } as unknown as SelectableArtworkLayer;
}

describe('isNestedChildHovered (R-L01, G-L10)', () => {
  it('returns true when an unlocked child is among the highlighted ids', () => {
    expect(isNestedChildHovered(layer(), new Set(['t1']))).toBe(true);
    expect(isNestedChildHovered(layer(), new Set(['other', 't1']))).toBe(true);
  });

  it('returns false when the child is not highlighted', () => {
    expect(isNestedChildHovered(layer(), new Set(['other']))).toBe(false);
    expect(isNestedChildHovered(layer(), new Set())).toBe(false);
  });

  it('returns false for a locked match (stays dark per G-L10)', () => {
    expect(isNestedChildHovered(layer({ locked: true }), new Set(['t1']))).toBe(false);
  });
});

// Review I2: a nested group or warp text inside a group draws its border from the
// object item, so the object must pick up marquee hits inside its own subtree.
describe('marqueeHitKeyInSubtree', () => {
  const group = {
    id: 'g1',
    type: 'OBJECT',
    layers: [
      { id: 't1', type: 'TEXT' },
      { id: 'g2', type: 'OBJECT', layers: [{ id: 't2', type: 'TEXT' }] },
    ],
  } as unknown as ArtworkObjectLayer;

  it('returns the marquee hits nested anywhere inside the object', () => {
    expect(marqueeHitKeyInSubtree(group, new Set(['g2', 't2']))).toBe('g2\nt2');
  });

  it('ignores the object itself and ids outside it', () => {
    expect(marqueeHitKeyInSubtree(group, new Set(['g1', 'elsewhere']))).toBe('');
  });

  it('returns an empty key when no marquee is in progress', () => {
    expect(marqueeHitKeyInSubtree(group, new Set())).toBe('');
  });
});

describe('textThumbnailSupportsBoxChrome (mirrors useArtworkTextFrameGeometry)', () => {
  it('returns true without warp or with warp none', () => {
    expect(textThumbnailSupportsBoxChrome(layer())).toBe(true);
    expect(textThumbnailSupportsBoxChrome(layer({ warp: { type: 'none' } }))).toBe(true);
  });

  it('returns false for circle warp', () => {
    expect(textThumbnailSupportsBoxChrome(layer({ warp: { type: 'circle' } }))).toBe(false);
  });

  it.each([
    'distort',
    'wave',
    'wrap',
  ] as const)('returns true for %s warp in normal mode', (type) => {
    expect(
      textThumbnailSupportsBoxChrome(layer({ warp: { type, payload: { mode: 'normal' } } })),
    ).toBe(true);
    expect(textThumbnailSupportsBoxChrome(layer({ warp: { type } }))).toBe(true);
  });

  it.each([
    'distort',
    'wave',
    'wrap',
  ] as const)('returns false for %s warp in transform mode', (type) => {
    expect(
      textThumbnailSupportsBoxChrome(layer({ warp: { type, payload: { mode: 'transform' } } })),
    ).toBe(false);
  });

  it('returns true for unknown warp types (self-highlight by default)', () => {
    expect(textThumbnailSupportsBoxChrome(layer({ warp: { type: 'curve' } }))).toBe(true);
  });
});
