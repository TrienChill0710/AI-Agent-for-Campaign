import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  customShapeUnitPath,
  MAX_CUSTOM_SHAPE_PATH,
} from '@makeit-pod/core/artwork/layers/wordcloud/engine/custom-shape';
import { OutlineNotDetectedError } from '@makeit-pod/core/artwork/layers/text/warp/engine/wrap/svgPathToKnots';
import { ShapeUploadError } from '@/components/artwork/editor/modals/shapeUploadError';
import { fileToCustomShape } from '../ui/panel/uploaded-shape-outline';

const NO_SHAPE = 'No shape found in this file. Try an image with a clear shape.';

const extract = vi.hoisted(() => vi.fn());
vi.mock('@/lib/artwork/warpText/wrap/outlineExtraction', () => ({
  extractOutlineFromFile: extract,
}));

const file = new File(['<svg/>'], 'logo.svg', { type: 'image/svg+xml' });
const outline = (points: { x: number; y: number }[], subPaths?: unknown[], aspectRatio = 1) => ({
  outline: { points, closed: true, subPaths },
  knots: [],
  aspectRatio,
});

/** Numbers of the path, as [x, y] pairs. */
const pairs = (path: string) => {
  const n = path.match(/-?\d*\.?\d+/g)?.map(Number) ?? [];
  return Array.from({ length: n.length / 2 }, (_, i) => [n[2 * i], n[2 * i + 1]]);
};

// A block body: a function returned from beforeEach runs as teardown (mockReset returns the mock).
beforeEach(() => {
  extract.mockReset();
});

describe('fileToCustomShape', () => {
  it('fits the outline into the unit box, keeping its aspect, centred', async () => {
    // A 2:1 rectangle as the extractor returns it: stretched over the 1000 x 1000 box.
    extract.mockResolvedValue(
      outline(
        [
          { x: 0, y: -500 },
          { x: 1000, y: -500 },
          { x: 1000, y: 500 },
          { x: 0, y: 500 },
        ],
        undefined,
        2,
      ),
    );
    const shape = await fileToCustomShape(file);
    expect(shape.name).toBe('logo.svg');
    expect(pairs(shape.path)).toEqual([
      [0, 0.25],
      [1, 0.25],
      [1, 0.75],
      [0, 0.75],
    ]);
    expect(customShapeUnitPath(shape.path)).not.toBeNull();
  });

  it('uses the sub-paths of a compound shape', async () => {
    const square = (x: number) => ({
      points: [
        { x, y: 0 },
        { x: x + 10, y: 0 },
        { x: x + 10, y: 10 },
        { x, y: 10 },
      ],
    });
    extract.mockResolvedValue(outline([], [square(0), square(20)]));
    const shape = await fileToCustomShape(file);
    expect(shape.path.match(/M/g)).toHaveLength(2);
  });

  it('simplifies a dense outline until it fits the stored cap', async () => {
    const points = Array.from({ length: 20_000 }, (_, i) => {
      const a = (i / 20_000) * Math.PI * 2;
      return { x: 500 + 400 * Math.cos(a), y: 500 + 400 * Math.sin(a) };
    });
    extract.mockResolvedValue(outline(points));
    const shape = await fileToCustomShape(file);
    expect(shape.path.length).toBeLessThanOrEqual(MAX_CUSTOM_SHAPE_PATH);
    expect(customShapeUnitPath(shape.path)).not.toBeNull();
  });

  it('keeps the largest sub-paths when there are too many to fit', async () => {
    // 600 small squares and one big one: points alone can never fit 600 rings in the cap.
    const square = (x: number, y: number, s: number) => ({
      points: [
        { x, y },
        { x: x + s, y },
        { x: x + s, y: y + s },
        { x, y: y + s },
      ],
    });
    const small = Array.from({ length: 600 }, (_, i) =>
      square((i % 30) * 30, 100 + Math.floor(i / 30) * 30, 5),
    );
    extract.mockResolvedValue(outline([], [...small, square(0, 0, 900)]));
    const shape = await fileToCustomShape(file);
    expect(shape.path.length).toBeLessThanOrEqual(MAX_CUSTOM_SHAPE_PATH);
    expect(customShapeUnitPath(shape.path)).not.toBeNull();
    // The big square survives: its corner (0, 0) maps to the unit box corner.
    expect(pairs(shape.path)).toContainEqual([0, 0]);
  });

  it('turns "no outline detected" (blank PNG, SVG without a path) into the no-shape message', async () => {
    extract.mockImplementation(async () => {
      throw new OutlineNotDetectedError('none');
    });
    const failure = fileToCustomShape(file);
    await expect(failure).rejects.toBeInstanceOf(ShapeUploadError);
    await expect(failure).rejects.toThrow(NO_SHAPE);
  });

  it('lets any other failure through for the generic message', async () => {
    const boom = new Error('decode failed');
    extract.mockImplementation(async () => {
      throw boom;
    });
    await expect(fileToCustomShape(file)).rejects.toBe(boom);
  });

  it('fails with a message the modal shows when the file has no outline', async () => {
    extract.mockResolvedValue(outline([]));
    const failure = fileToCustomShape(file);
    await expect(failure).rejects.toBeInstanceOf(ShapeUploadError);
    await expect(failure).rejects.toThrow('No shape found in this file.');
  });
});
