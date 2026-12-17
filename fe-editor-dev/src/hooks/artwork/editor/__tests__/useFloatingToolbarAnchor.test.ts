import { describe, expect, it } from 'vitest';
import {
  computeFloatingToolbarAnchor,
  computeRotatedAabb,
} from '@/hooks/artwork/editor/useFloatingToolbarAnchor';

describe('computeRotatedAabb', () => {
  it('keeps an axis-aligned box unchanged', () => {
    expect(computeRotatedAabb({ width: 200, height: 80, rotation: 0 })).toEqual({
      width: 200,
      height: 80,
    });
  });

  it('swaps width/height for a 90° rotation', () => {
    // cos(90°) ≈ 6.1e-17 leaks a tiny float error into the result.
    const aabb = computeRotatedAabb({ width: 100, height: 50, rotation: 90 });
    expect(aabb.width).toBeCloseTo(50, 10);
    expect(aabb.height).toBeCloseTo(100, 10);
  });

  it('treats negative rotation identically (abs of sin/cos)', () => {
    const aabb = computeRotatedAabb({ width: 100, height: 50, rotation: -90 });
    expect(aabb.width).toBeCloseTo(50, 10);
    expect(aabb.height).toBeCloseTo(100, 10);
  });

  it('defaults to no rotation when undefined', () => {
    expect(
      computeRotatedAabb({ width: 100, height: 50, rotation: undefined as unknown as number }),
    ).toEqual({ width: 100, height: 50 });
  });
});

describe('computeFloatingToolbarAnchor', () => {
  it('anchors at the center-top of an axis-aligned box', () => {
    const anchor = computeFloatingToolbarAnchor({
      x: 100,
      y: 100,
      width: 200,
      height: 80,
      rotation: 0,
    });

    expect(anchor.screenX).toBe(200); // 100 + 200 / 2
    expect(anchor.screenY).toBe(100); // top edge — the screen-px gap is applied by the shell, not the anchor
  });

  it('anchors above the top of a rotated box (rotation-aware)', () => {
    // A 100x50 box rotated 90° becomes effectively 50x100.
    // halfRotatedHeight = (50 * |cos 90| + 100 * |sin 90|) / 2 = 50.
    const anchor = computeFloatingToolbarAnchor({
      x: 200,
      y: 200,
      width: 100,
      height: 50,
      rotation: 90,
    });

    expect(anchor.screenX).toBe(250); // 200 + 100 / 2
    expect(anchor.screenY).toBe(175); // cy - halfRotatedHeight
  });

  it('treats negative rotation as its absolute sine/cosine value', () => {
    const anchor = computeFloatingToolbarAnchor({
      x: 0,
      y: 0,
      width: 100,
      height: 50,
      rotation: -90,
    });

    expect(anchor.screenX).toBe(50);
    expect(anchor.screenY).toBe(-25); // cy - halfRotatedHeight
  });

  it('defaults to no rotation when rotation is undefined', () => {
    const anchor = computeFloatingToolbarAnchor({
      x: 0,
      y: 0,
      width: 100,
      height: 50,
      rotation: undefined as unknown as number,
    });

    expect(anchor.screenX).toBe(50);
    expect(anchor.screenY).toBe(0); // top edge
  });
});
