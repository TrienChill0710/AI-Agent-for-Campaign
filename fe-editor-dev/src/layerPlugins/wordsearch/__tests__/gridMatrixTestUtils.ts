import { vi } from 'vitest';

/** jsdom has no layout: give the matrix a 400×400 box at the origin. */
export const MATRIX_BOX = 400;

export function stubMatrixBox(): void {
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
    left: 0,
    top: 0,
    x: 0,
    y: 0,
    width: MATRIX_BOX,
    height: MATRIX_BOX,
    right: MATRIX_BOX,
    bottom: MATRIX_BOX,
    toJSON: () => ({}),
  });
}

/** Pointer coordinates in the middle of cell (c, r) of a `max`×`max` matrix. */
export const at = (max: number, c: number, r: number) => {
  const cell = MATRIX_BOX / max;
  return { clientX: (c - 0.5) * cell, clientY: (r - 0.5) * cell };
};
