import { describe, expect, it } from 'vitest';
import { fileToCustomShape } from '../ui/panel/uploaded-shape-outline';

/** Numbers of the path, as [x, y] pairs. */
const pairs = (path: string) => {
  const n = path.match(/-?\d*\.?\d+/g)?.map(Number) ?? [];
  return Array.from({ length: n.length / 2 }, (_, i) => [n[2 * i], n[2 * i + 1]]);
};

describe('fileToCustomShape with the real outline extractor', () => {
  it('keeps the proportions of a 2:1 SVG rectangle (not stretched to a square)', async () => {
    const svg =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 100"><path d="M0 0 L200 0 L200 100 L0 100 Z"/></svg>';
    const shape = await fileToCustomShape(new File([svg], 'band.svg', { type: 'image/svg+xml' }));
    const pts = pairs(shape.path);
    const xs = pts.map(([x]) => x);
    const ys = pts.map(([, y]) => y);
    expect(Math.min(...xs)).toBeCloseTo(0, 2);
    expect(Math.max(...xs)).toBeCloseTo(1, 2);
    expect(Math.min(...ys)).toBeCloseTo(0.25, 1);
    expect(Math.max(...ys)).toBeCloseTo(0.75, 1);
  });
});
