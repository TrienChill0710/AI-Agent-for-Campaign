import type { WrapOutlinePath } from '@makeit-pod/core/artwork/layers/text/warp/engine/types';
import { OutlineNotDetectedError } from '@makeit-pod/core/artwork/layers/text/warp/engine/wrap/svgPathToKnots';
import { ShapeUploadError } from '@/components/artwork/editor/modals/shapeUploadError';
import { extractOutlineFromFile } from '@/lib/artwork/warpText/wrap/outlineExtraction';
import {
  customShapeName,
  customShapeUnitPath,
  MAX_CUSTOM_SHAPE_PATH,
  type WcCustomShape,
} from '@makeit-pod/core/artwork/layers/wordcloud/engine/custom-shape';

/** Reference box the outline is extracted in (any size: it is normalised to the unit box). */
const EXTRACT_SIZE = 1000;
/** Points kept per outline at first; halved while the path is longer than the stored cap. */
const FIRST_POINT_BUDGET = 400;

type Point = { x: number; y: number };

const NO_SHAPE_MESSAGE = 'No shape found in this file. Try an image with a clear shape.';
// Also a shape too thin or small to hold words (an outline below the minimum area).
const TOO_DETAILED_MESSAGE = 'This shape cannot be used: try a simpler, solid shape.';

/** Every `step`-th point (the first always kept). */
const decimate = (points: Point[], step: number) => points.filter((_, i) => i % step === 0);

const num = (v: number) => String(Math.round(v * 1000) / 1000);

/** Shoelace area (unsigned): how much of the shape a sub-path covers. */
function ringArea(ring: Point[]): number {
  let twice = 0;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i];
    const b = ring[(i + 1) % ring.length];
    twice += a.x * b.y - b.x * a.y;
  }
  return Math.abs(twice) / 2;
}

/** The `keep` largest sub-paths, in their original order (winding and holes kept). */
function largestRings(rings: Point[][], keep: number): Point[][] {
  if (keep >= rings.length) return rings;
  const areas = rings.map(ringArea);
  const cut = [...areas].sort((a, b) => b - a)[keep - 1];
  // Ties at the cut fill what the larger ones leave, first come first kept.
  let ties = keep - areas.filter((a) => a > cut).length;
  return rings.filter((_, i) => areas[i] > cut || (areas[i] === cut && ties-- > 0));
}

/**
 * The outlines fitted into the unit box (aspect kept, centred), as `M … L … Z` path data with
 * at most `budget` points per outline. Outlines left with fewer than 3 points are dropped.
 */
function toUnitPath(rings: Point[][], budget: number): string {
  // A loop, not Math.min(...points): a traced PNG can have more points than call arguments.
  let minX = Number.POSITIVE_INFINITY;
  let minY = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  let maxY = Number.NEGATIVE_INFINITY;
  for (const ring of rings) {
    for (const p of ring) {
      minX = Math.min(minX, p.x);
      maxX = Math.max(maxX, p.x);
      minY = Math.min(minY, p.y);
      maxY = Math.max(maxY, p.y);
    }
  }
  const scale = 1 / Math.max(maxX - minX, maxY - minY);
  const ox = (1 - (maxX - minX) * scale) / 2;
  const oy = (1 - (maxY - minY) * scale) / 2;
  return rings
    .map((ring) => decimate(ring, Math.max(1, Math.ceil(ring.length / budget))))
    .filter((ring) => ring.length >= 3)
    .map((ring) => {
      const pts = ring.map(
        (p, i) =>
          `${i ? 'L' : 'M'} ${num(ox + (p.x - minX) * scale)} ${num(oy + (p.y - minY) * scale)}`,
      );
      return `${pts.join(' ')} Z`;
    })
    .join(' ');
}

/**
 * The visible shapes of an extracted outline: its sub-paths, else the outline itself. The
 * extractor stretches the shape over width x height (here a square), so y is scaled back by
 * the aspect ratio it reports (width / height) to keep the real proportions.
 */
function ringsOf(outline: WrapOutlinePath, aspectRatio: number): Point[][] {
  const parts = outline.subPaths?.length ? outline.subPaths : [outline];
  const ky = aspectRatio > 0 && Number.isFinite(aspectRatio) ? 1 / aspectRatio : 1;
  return parts
    .map((part) => part.points.map((p) => ({ x: p.x, y: p.y * ky })))
    .filter((points) => points.length >= 3);
}

/**
 * An uploaded PNG / SVG (already validated) → the outline a Word Cloud stores. Read from the
 * local file: the server re-serves uploaded SVGs without their path data. Too much detail
 * first loses points, then the smallest sub-paths. Throws a `ShapeUploadError` (shown as is)
 * when no outline is found (blank image, no shape in the SVG) or none fits.
 */
export async function fileToCustomShape(file: File): Promise<WcCustomShape> {
  const { outline, aspectRatio } = await extractOutlineFromFile(
    file,
    EXTRACT_SIZE,
    EXTRACT_SIZE,
  ).catch((error: unknown) => {
    // Blank / solid PNG, SVG without a path: the same file can never work.
    throw error instanceof OutlineNotDetectedError ? new ShapeUploadError(NO_SHAPE_MESSAGE) : error;
  });
  const rings = ringsOf(outline, aspectRatio);
  if (!rings.length) throw new ShapeUploadError(NO_SHAPE_MESSAGE);
  for (let keep = rings.length; keep >= 1; keep = keep === 1 ? 0 : Math.ceil(keep / 2)) {
    const kept = largestRings(rings, keep);
    for (let budget = FIRST_POINT_BUDGET; budget >= 3; budget = Math.floor(budget / 2)) {
      const path = toUnitPath(kept, budget);
      if (path.length <= MAX_CUSTOM_SHAPE_PATH && customShapeUnitPath(path)) {
        return { name: customShapeName(file.name), path };
      }
    }
  }
  throw new ShapeUploadError(TOO_DETAILED_MESSAGE);
}
