import { describe, expect, it } from 'vitest';
import type { RotatedRect } from '@makeit-pod/core/shared/geometry/bounds';
import { buildChromeBox, isSameChromeBox, type Box } from '../multiSelectionChromeHelpers';

const BOX: Box = { x: 10, y: 20, width: 100, height: 50, rotation: 15 };

function frame(over: Partial<RotatedRect> = {}): RotatedRect {
  return { x: 0, y: 0, width: 100, height: 50, rotation: 0, ...over };
}

describe('isSameChromeBox', () => {
  it('treats the same reference as unchanged', () => {
    expect(isSameChromeBox(BOX, BOX)).toBe(true);
  });

  it('treats a structurally equal box as unchanged', () => {
    expect(isSameChromeBox(BOX, { ...BOX })).toBe(true);
  });

  it.each([
    ['x', { x: 11 }],
    ['y', { y: 21 }],
    ['width', { width: 101 }],
    ['height', { height: 51 }],
    ['rotation', { rotation: 16 }],
  ])('detects a change in %s', (_field, patch) => {
    expect(isSameChromeBox(BOX, { ...BOX, ...patch })).toBe(false);
  });

  it('handles a null on either side', () => {
    expect(isSameChromeBox(null, null)).toBe(true);
    expect(isSameChromeBox(BOX, null)).toBe(false);
    expect(isSameChromeBox(null, BOX)).toBe(false);
  });

  it('reports a rebuilt box from unchanged frames as unchanged', () => {
    const frames = [frame(), frame({ x: 200 })];
    const first = buildChromeBox(frames, 0, 'multi');
    const second = buildChromeBox(frames, 0, 'multi');

    expect(first).not.toBe(second);
    expect(isSameChromeBox(first, second)).toBe(true);
  });

  it('reports a box rebuilt from a taller frame as changed', () => {
    const before = buildChromeBox([frame()], 0, 'multi');
    const after = buildChromeBox([frame({ height: 400 })], 0, 'multi');

    expect(isSameChromeBox(before, after)).toBe(false);
  });
});
