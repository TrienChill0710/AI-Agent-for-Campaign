import { afterEach, assert, describe, expect, it } from 'vitest';

import {
  computeMeasuredSizeShift,
  computeWarpBoundsShift,
  isAnyDragActive,
} from '@/components/artwork/editor/layers/text/artworkTextWarpHelpers';
import { distortDragState } from '@/lib/artwork/warpText/distort/distortDragState';
import { waveDragState } from '@/lib/artwork/warpText/wave/waveDragState';
import { wrapDragState } from '@/lib/artwork/warpText/wrap/wrapDragState';
import type { ArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/schema';
import { createDefaultArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/defaults';

function makeLayer(overrides: {
  flipX?: boolean;
  flipY?: boolean;
  rotation?: number;
  font?: number;
}): ArtworkTextLayer {
  const base = createDefaultArtworkTextLayer({ x: 100, y: 200, zCoordinate: 1 });
  return {
    ...base,
    transform: {
      flipX: overrides.flipX ?? false,
      flipY: overrides.flipY ?? false,
    },
    rotation: overrides.rotation ?? 0,
    font: { ...base.font, size: overrides.font ?? base.font.size },
  };
}

/**
 * The board-space shift for a flipped+rotated layer after a warp-bounds delta.
 * `computeWarpBoundsShift` and `computeMeasuredSizeShift` share the same rotation
 * math but operate on different delta scales (full vs half). Both must use the
 * SAME sign on the sinT cross-terms so flip+rotate keeps the ink pinned.
 *
 * Before the fix, `computeWarpBoundsShift` swapped signX/signY on the sinT terms
 * → it only matched `computeMeasuredSizeShift` when signX == signY (no flip or
 * double-flip). A single flip + any non-zero rotation produced a wrong shift →
 * the knot jumped on transform-mode drag.
 *
 * Formula (after fix):
 *   shiftX = deltaX * (1 - signX * cosT) + signY * sinT * deltaY
 *   shiftY = deltaY * (1 - signY * cosT) - signX * sinT * deltaX
 */
describe('flip + rotate shift helpers', () => {
  describe('computeWarpBoundsShift', () => {
    it('returns null for a negligible delta (no shift)', () => {
      const layer = makeLayer({ flipX: true, rotation: 45 });
      expect(computeWarpBoundsShift(0.0001, 0.0001, layer)).toBeNull();
    });

    it('no flip, no rotation: zero shift → null', () => {
      const layer = makeLayer({});
      // signX=signY=1, cosT=1, sinT=0 → shiftX=0, shiftY=0 → null
      expect(computeWarpBoundsShift(10, 20, layer)).toBeNull();
    });

    it('flipX only (sinT=0): cos term mirrors, Y unaffected', () => {
      const layer = makeLayer({ flipX: true, rotation: 0 });
      const result = computeWarpBoundsShift(10, 20, layer);
      // signX=-1, signY=1, cosT=1, sinT=0
      // shiftX = 10*(1-(-1)*1) + 0 = 20
      // shiftY = 20*(1-1*1) - 0 = 0
      expect(result?.shiftX).toBeCloseTo(20, 5);
      expect(result?.shiftY).toBeCloseTo(0, 5);
    });

    it('flipY only (sinT=0): cos term mirrors, X unaffected', () => {
      const layer = makeLayer({ flipY: true, rotation: 0 });
      const result = computeWarpBoundsShift(10, 20, layer);
      // signX=1, signY=-1, cosT=1, sinT=0
      // shiftX = 10*(1-1*1) + 0 = 0
      // shiftY = 20*(1-(-1)*1) - 0 = 40
      expect(result?.shiftX).toBeCloseTo(0, 5);
      expect(result?.shiftY).toBeCloseTo(40, 5);
    });

    it('rotation only (signX=signY=1): matches the no-flip rotated case', () => {
      const layer = makeLayer({ rotation: 90 });
      const result = computeWarpBoundsShift(10, 20, layer);
      // cosT=0, sinT=1, signX=signY=1
      // shiftX = 10 + 20 = 30
      // shiftY = 20 - 10 = 10
      expect(result?.shiftX).toBeCloseTo(30, 5);
      expect(result?.shiftY).toBeCloseTo(10, 5);
    });

    it('flipX + rotation 90°: sinT cross-term uses signY (not signX)', () => {
      const layer = makeLayer({ flipX: true, rotation: 90 });
      const result = computeWarpBoundsShift(10, 20, layer);
      // cosT=0, sinT=1, signX=-1, signY=1
      // CORRECT: shiftX = 10 + 1*20 = 30, shiftY = 20 - (-1)*10 = 30
      // WRONG (old): shiftX = 10 + (-1)*20 = -10, shiftY = 20 - 1*10 = 10
      expect(result?.shiftX).toBeCloseTo(30, 5);
      expect(result?.shiftY).toBeCloseTo(30, 5);
    });

    it('flipY + rotation 90°: sinT cross-term uses signX (not signY)', () => {
      const layer = makeLayer({ flipY: true, rotation: 90 });
      const result = computeWarpBoundsShift(10, 20, layer);
      // cosT=0, sinT=1, signX=1, signY=-1
      // CORRECT: shiftX = 10 + (-1)*20 = -10, shiftY = 20 - 1*10 = 10
      // WRONG (old): shiftX = 10 + (-1)*20 = -10 (matches), shiftY = 20 - (-1)*10 = 30
      expect(result?.shiftX).toBeCloseTo(-10, 5);
      expect(result?.shiftY).toBeCloseTo(10, 5);
    });

    it('flipXY + rotation 90°: signX=signY=-1 (swap is no-op, matches rotation-only)', () => {
      const layer = makeLayer({ flipX: true, flipY: true, rotation: 90 });
      const result = computeWarpBoundsShift(10, 20, layer);
      // cosT=0, sinT=1, signX=signY=-1
      // shiftX = 10 + (-1)*20 = -10
      // shiftY = 20 - (-1)*10 = 30
      expect(result?.shiftX).toBeCloseTo(-10, 5);
      expect(result?.shiftY).toBeCloseTo(30, 5);
    });

    it('flipX + rotation 45°: matches computeMeasuredSizeShift (same formula, full vs half delta)', () => {
      const layer = makeLayer({ flipX: true, rotation: 45 });
      assertFullVsHalfShift(layer);
    });

    it('flipY + rotation 45°: matches computeMeasuredSizeShift (same formula, full vs half delta)', () => {
      const layer = makeLayer({ flipY: true, rotation: 45 });
      assertFullVsHalfShift(layer);
    });

    it('flipXY + rotation 45°: matches computeMeasuredSizeShift (same formula, full vs half delta)', () => {
      const layer = makeLayer({ flipX: true, flipY: true, rotation: 45 });
      assertFullVsHalfShift(layer);
    });
  });

  /**
   * The full-delta helper must produce exactly 2× the half-delta helper's shift,
   * proving they share the same rotation+flip formula (only the delta scale differs).
   */
  function assertFullVsHalfShift(layer: ArtworkTextLayer): void {
    const full = computeWarpBoundsShift(10, 20, layer);
    const half = computeMeasuredSizeShift(10, 20, layer);
    assert.isNotNull(full, 'computeWarpBoundsShift returned null for a non-zero delta');
    assert.isNotNull(half, 'computeMeasuredSizeShift returned null for a non-zero delta');
    assert(
      full !== null && half !== null,
      'Both shifts must be non-null to compare (guard for TS narrowing)',
    );
    if (full !== null && half !== null) {
      expect(full.shiftX).toBeCloseTo(half.shiftX * 2, 5);
      expect(full.shiftY).toBeCloseTo(half.shiftY * 2, 5);
    }
  }

  describe('computeMeasuredSizeShift', () => {
    it('returns null for a negligible delta (no shift)', () => {
      const layer = makeLayer({ flipX: true, rotation: 45 });
      expect(computeMeasuredSizeShift(0.0001, 0.0001, layer)).toBeNull();
    });

    it('flipX + rotation 90°: sinT cross-term uses signY', () => {
      const layer = makeLayer({ flipX: true, rotation: 90 });
      // deltaW=10, deltaH=20, cosT=0, sinT=1, signX=-1, signY=1
      // shiftX = (10/2)*(1-0) + (1*20*1)/2 = 5 + 10 = 15
      // shiftY = (20/2)*(1-0) - (-1*10*1)/2 = 10 + 5 = 15
      const result = computeMeasuredSizeShift(10, 20, layer);
      expect(result?.shiftX).toBeCloseTo(15, 5);
      expect(result?.shiftY).toBeCloseTo(15, 5);
    });

    it('flipY + rotation 90°: sinT cross-term uses signX', () => {
      const layer = makeLayer({ flipY: true, rotation: 90 });
      // signX=1, signY=-1
      // shiftX = 5 + (-1*20)/2 = 5 - 10 = -5
      // shiftY = 10 - (1*10)/2 = 10 - 5 = 5
      const result = computeMeasuredSizeShift(10, 20, layer);
      expect(result?.shiftX).toBeCloseTo(-5, 5);
      expect(result?.shiftY).toBeCloseTo(5, 5);
    });
  });
});

/**
 * `isAnyDragActive()` is the gate that keeps the warp-state hook from writing
 * measure/warp-meta back into React state while a gesture is in flight. It must
 * cover BOTH the knot-handle drags AND the bounding-box resize flags — the box
 * resize writes the store on every drag move and the render node reports
 * measure/meta back; without the resize flags in the gate, those write-backs
 * ping-pong until React error #185 ("Maximum update depth exceeded").
 */
describe('isAnyDragActive', () => {
  afterEach(() => {
    distortDragState.active = false;
    distortDragState.resizeActive = false;
    waveDragState.active = false;
    waveDragState.resizeFontSize = 0;
    wrapDragState.active = false;
    wrapDragState.resizeActive = false;
  });

  it('is false when no gesture is in flight', () => {
    expect(isAnyDragActive()).toBe(false);
  });

  it('is true while a distort knot handle is dragged (active)', () => {
    distortDragState.active = true;
    expect(isAnyDragActive()).toBe(true);
  });

  it('is true while a distort bounding-box resize is in flight (resizeActive)', () => {
    distortDragState.resizeActive = true;
    expect(isAnyDragActive()).toBe(true);
  });

  it('is true while a wave knot handle is dragged (active)', () => {
    waveDragState.active = true;
    expect(isAnyDragActive()).toBe(true);
  });

  it('is true while a wave bounding-box resize is in flight (resizeFontSize > 0)', () => {
    waveDragState.resizeFontSize = 24;
    expect(isAnyDragActive()).toBe(true);
  });

  it('is true while a wrap knot handle is dragged (active)', () => {
    wrapDragState.active = true;
    expect(isAnyDragActive()).toBe(true);
  });

  it('is true while a wrap bounding-box resize is in flight (resizeActive)', () => {
    wrapDragState.resizeActive = true;
    expect(isAnyDragActive()).toBe(true);
  });
});
