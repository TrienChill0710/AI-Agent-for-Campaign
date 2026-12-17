import { describe, expect, it } from 'vitest';
import {
  buildInsertedKnot,
  deformOutlineRegion,
  deformOutlineRegionByDelta,
  distanceToOutline,
  ensureKnotAnchorsOnOutline,
  projectOntoOutline,
  resampleKnotSpan,
  SAMPLES_PER_SEGMENT,
  syncKnotsToOutline,
} from '../WrapShapeOutlineHandles';
import type { Point } from '@makeit-pod/core/shared/geometry/point';
import type { WrapOutlinePath } from '@makeit-pod/core/artwork/layers/text/warp/engine/types';

/** Samples a baked knot adds between its anchors: both cubic halves plus the knot. */
const SPAN = SAMPLES_PER_SEGMENT * 2 - 1;
/** A pull radius reaching past the baked anchors, so the falloff is observable
 *  beyond the re-baked span (`regionRadius` gives 32 for these small fixtures). */
const WIDE_RADIUS = SAMPLES_PER_SEGMENT * 2;

function square(): WrapOutlinePath {
  return {
    points: [
      { x: 0, y: 0 },
      { x: 100, y: 0 },
      { x: 100, y: 100 },
      { x: 0, y: 100 },
    ],
    closed: true,
  };
}

/** Dense closed square (200 samples, 2px apart) — mirrors the production
 *  outline sampling density so span/region math is exercised realistically. */
function denseSquare(): Point[] {
  const pts: Point[] = [];
  for (let i = 0; i < 50; i++) pts.push({ x: i * 2, y: 0 });
  for (let i = 0; i < 50; i++) pts.push({ x: 100, y: i * 2 });
  for (let i = 0; i < 50; i++) pts.push({ x: 100 - i * 2, y: 100 });
  for (let i = 0; i < 50; i++) pts.push({ x: 0, y: 100 - i * 2 });
  return pts;
}

/** Index of the sample nearest (x, y), or -1 when nothing is within `tol`. */
function findNear(pts: Point[], x: number, y: number, tol = 0.5): number {
  let best = -1;
  let bestD = Number.POSITIVE_INFINITY;
  for (let i = 0; i < pts.length; i++) {
    const d = Math.hypot(pts[i].x - x, pts[i].y - y);
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  }
  return bestD <= tol ? best : -1;
}

/** Max |y| deviation of the outline run from `from` until the top-right corner
 *  (100,0) — the P→B half of a knot on the dense square's top edge. */
function maxBendUntilCorner(pts: Point[], from: number): number {
  let max = 0;
  for (let i = from; i < pts.length; i++) {
    const p = pts[i];
    if (Math.abs(p.y) > max) max = Math.abs(p.y);
    if (p.x === 100 && p.y === 0) break;
  }
  return max;
}

describe('distanceToOutline', () => {
  it('returns 0 for a point on the outline', () => {
    expect(distanceToOutline({ x: 50, y: 0 }, square().points)).toBeCloseTo(0, 5);
  });
  it('returns the distance to the nearest edge for an interior point', () => {
    expect(distanceToOutline({ x: 50, y: 50 }, square().points)).toBeCloseTo(50, 5);
  });
});

describe('projectOntoOutline', () => {
  it('projects onto the nearest edge', () => {
    const hit = projectOntoOutline({ x: 50, y: 50 }, square().points);
    expect(hit).not.toBeNull();
    expect(hit?.index).toBe(0);
    expect(hit?.point).toEqual({ x: 50, y: 0 });
  });
  it('projects onto a vertical edge', () => {
    const hit = projectOntoOutline({ x: 120, y: 50 }, square().points);
    expect(hit).not.toBeNull();
    expect(hit?.index).toBe(1);
    expect(hit?.point).toEqual({ x: 100, y: 50 });
  });
});

describe('buildInsertedKnot (Bezier-style insert)', () => {
  const a = { x: 0, y: 0 };
  const b = { x: 100, y: 0 };
  const p = { x: 50, y: 0 };

  it('anchors the knot on the edge endpoints', () => {
    const knot = buildInsertedKnot(a, b, p);
    expect(knot.anchorA).toEqual(a);
    expect(knot.anchorB).toEqual(b);
    expect(knot.point).toEqual(p);
  });
  it('places both handles on the edge tangent at 1/3 of each half', () => {
    const knot = buildInsertedKnot(a, b, p);
    // dIn = min(|A→P|, len/3) = 100/3; handleIn = P − tangent·dIn.
    expect(knot.handleIn.x).toBeCloseTo(50 - 100 / 3, 5);
    expect(knot.handleIn.y).toBeCloseTo(0, 5);
    expect(knot.handleOut.x).toBeCloseTo(50 + 100 / 3, 5);
    expect(knot.handleOut.y).toBeCloseTo(0, 5);
  });
  it('clamps the handle reach to 1/3 of the edge when P is near an endpoint', () => {
    const knot = buildInsertedKnot(a, b, { x: 10, y: 0 });
    // |A→P| = 10 < len/3 → dIn = 10 → handleIn lands back on A.
    expect(knot.handleIn.x).toBeCloseTo(0, 5);
    // dOut = min(90, 100/3) → handleOut at 10 + 100/3.
    expect(knot.handleOut.x).toBeCloseTo(10 + 100 / 3, 5);
  });
  it('rotates with a diagonal edge', () => {
    const knot = buildInsertedKnot({ x: 0, y: 0 }, { x: 100, y: 100 }, { x: 50, y: 50 });
    // dIn = min(|A→P| = 70.7, len/3 = 47.14) = 47.14 — handle reach clamps to 1/3 of the edge.
    const off = Math.hypot(knot.point.x - knot.handleIn.x, knot.point.y - knot.handleIn.y);
    expect(off).toBeCloseTo(Math.hypot(100, 100) / 3, 5);
    expect(knot.handleIn.x).toBeCloseTo(knot.handleIn.y, 5);
  });
  it('pins the handles at a fixed arm length when armLen is given (dense edges)', () => {
    const knot = buildInsertedKnot({ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 50, y: 0 }, 24);
    // Both handles sit 24 units from the knot on the edge tangent — visibly
    // extended like the wave/distort arms, never on top of the knot.
    const inOff = Math.hypot(knot.handleIn.x - knot.point.x, knot.handleIn.y - knot.point.y);
    const outOff = Math.hypot(knot.handleOut.x - knot.point.x, knot.handleOut.y - knot.point.y);
    expect(inOff).toBeCloseTo(24, 5);
    expect(outOff).toBeCloseTo(24, 5);
    expect(knot.handleIn.y).toBeCloseTo(0, 5);
    expect(knot.handleOut.y).toBeCloseTo(0, 5);
    // The initial curve is still exactly the straight edge (collinear controls).
    const next = resampleKnotSpan(
      [
        { x: 0, y: 0 },
        { x: 100, y: 0 },
      ],
      knot,
    );
    for (const p of next) expect(p.y).toBeCloseTo(0, 5);
  });
  it('keeps the controls on the line at creation (no gap to the outline)', () => {
    // Dense edge (the real outline samples are ~1-2 units apart): the default
    // creation puts the tangent controls on the line itself — the long arms
    // are a display-only extension, so the knot never floats off the
    // silhouette.
    const knot = buildInsertedKnot({ x: 0, y: 0 }, { x: 2, y: 0 }, { x: 1, y: 0 });
    expect(Math.hypot(knot.handleIn.x - knot.point.x, knot.handleIn.y - knot.point.y)).toBeLessThan(
      1,
    );
    expect(
      Math.hypot(knot.handleOut.x - knot.point.x, knot.handleOut.y - knot.point.y),
    ).toBeLessThan(1);
    expect(knot.handleIn.y).toBeCloseTo(0, 5);
    expect(knot.handleOut.y).toBeCloseTo(0, 5);
  });
});

describe('resampleKnotSpan (bake curve into the polygon)', () => {
  it('replaces the span between the anchors with sampled curve points', () => {
    const points: Point[] = [
      { x: 0, y: 0 },
      { x: 100, y: 0 },
      { x: 100, y: 100 },
    ];
    const knot = buildInsertedKnot(points[0], points[1], { x: 50, y: 0 });
    const next = resampleKnotSpan(points, knot);
    expect(next[0]).toEqual(points[0]);
    expect(next[next.length - 1]).toEqual(points[2]);
    // 2 + SPAN baked span points + 1 untouched trailing point.
    expect(next).toHaveLength(2 + SPAN + 1);
    // The knot itself lands at indexA + SAMPLES_PER_SEGMENT.
    expect(next[SAMPLES_PER_SEGMENT]).toEqual(knot.point);
  });
  it('initial collinear handles reproduce the straight edge exactly', () => {
    const points: Point[] = [
      { x: 0, y: 0 },
      { x: 100, y: 0 },
      { x: 100, y: 100 },
    ];
    const knot = buildInsertedKnot(points[0], points[1], { x: 50, y: 0 });
    const next = resampleKnotSpan(points, knot);
    for (let i = 0; i <= SAMPLES_PER_SEGMENT; i++) {
      expect(next[i].y).toBeCloseTo(0, 5);
      expect(next[i].x).toBeGreaterThanOrEqual(0);
      expect(next[i].x).toBeLessThanOrEqual(100);
    }
  });
  it('bulges the curve when a handle is dragged off the tangent', () => {
    const points: Point[] = [
      { x: 0, y: 0 },
      { x: 100, y: 0 },
      { x: 100, y: 100 },
    ];
    const knot = buildInsertedKnot(points[0], points[1], { x: 50, y: 0 });
    const bulged = resampleKnotSpan(points, {
      ...knot,
      handleOut: { x: 75, y: 40 },
    });
    // The P→B half (the samples after the knot) must deviate from the baseline.
    const maxRise = Math.max(
      ...bulged.slice(SAMPLES_PER_SEGMENT + 1, 2 * SAMPLES_PER_SEGMENT).map((p) => Math.abs(p.y)),
    );
    expect(maxRise).toBeGreaterThan(10);
    // The A→P span stays on the baseline (handleIn untouched, collinear).
    for (let i = 0; i <= SAMPLES_PER_SEGMENT; i++) {
      expect(bulged[i].y).toBeCloseTo(0, 5);
    }
    // The knot anchor itself stays put.
    expect(bulged[SAMPLES_PER_SEGMENT]).toEqual(knot.point);
  });
  it('returns the same array when the anchors are missing (defensive)', () => {
    const points: Point[] = [
      { x: 0, y: 0 },
      { x: 100, y: 0 },
    ];
    const knot = buildInsertedKnot({ x: 9, y: 9 }, { x: 99, y: 9 }, { x: 50, y: 9 });
    expect(resampleKnotSpan(points, knot)).toBe(points);
  });
  it('bakes a knot on the closing (wrap-around) edge', () => {
    const points: Point[] = [
      { x: 0, y: 0 },
      { x: 100, y: 0 },
      { x: 100, y: 100 },
      { x: 0, y: 100 },
    ];
    // Closing edge = (0,100) → (0,0). In array order A comes AFTER B.
    const knot = buildInsertedKnot(points[3], points[0], { x: 0, y: 50 });
    const next = resampleKnotSpan(points, knot);
    expect(next).toHaveLength(4 + SPAN);
    // Original order preserved: starts at points[0], the span ends approaching it.
    expect(next[0]).toEqual(points[0]);
    expect(next[next.length - 1].x).toBeCloseTo(0, 5);
    expect(Math.abs(next[next.length - 1].y)).toBeLessThan(10);
    // The wrapped span curves the closing edge: knot lands at indexA + SAMPLES_PER_SEGMENT.
    expect(next[3 + SAMPLES_PER_SEGMENT]).toEqual(knot.point);
    const flat = next.filter((p) => p.y !== 0 && p.y !== 100);
    expect(flat.length).toBeGreaterThan(10);
  });
  it('matches the anchors by last occurrence (consecutive duplicate present)', () => {
    const points: Point[] = [
      { x: 0, y: 0 },
      { x: 0, y: 0 },
      { x: 100, y: 0 },
      { x: 100, y: 100 },
    ];
    // Knot on edge (0,0)→(100,0) — anchorA matches BOTH index 0 and 1.
    const knot = buildInsertedKnot(points[1], points[2], { x: 50, y: 0 });
    const next = resampleKnotSpan(points, knot);
    // The consecutive duplicate (0,0) is deduped by resampleKnotSpan.
    expect(next).toHaveLength(4 + SPAN - 1);
    expect(next[0]).toEqual(points[0]);
    // Knot = indexA + SAMPLES_PER_SEGMENT; indexA = 0 (the surviving (0,0)).
    expect(next[SAMPLES_PER_SEGMENT]).toEqual(knot.point);
  });
  it('dedupes the degenerate run when the knot sits on a vertex (P === B)', () => {
    // A=(0,0), B=(100,0), knot AT B — the P→B cubic collapses into a run of
    // identical samples which degenerates the polygon (small crack in the
    // rendered line).
    const points = square().points;
    const knot = buildInsertedKnot(points[0], points[1], { x: 100, y: 0 });
    const next = resampleKnotSpan(points, knot);
    expect(next.length).toBeLessThan(points.length + SPAN);
    for (let i = 1; i < next.length; i++) {
      expect(next[i].x === next[i - 1].x && next[i].y === next[i - 1].y).toBe(false);
    }
    expect(next[0].x === next[next.length - 1].x && next[0].y === next[next.length - 1].y).toBe(
      false,
    );
  });
});

describe('deformOutlineRegion (distort-style knot drag)', () => {
  it('pulls the whole neighborhood with a smooth falloff', () => {
    const points = denseSquare();
    const knot = buildInsertedKnot(points[24], points[25], { x: 49, y: 0 });
    const resampled = resampleKnotSpan(points, knot);
    const result = deformOutlineRegion(resampled, knot, { x: 50, y: 40 }, 32);
    // The re-baked knot follows the drag fully.
    const knotIdx = findNear(result.points, 50, 40);
    expect(knotIdx).toBeGreaterThanOrEqual(0);
    // Near the knot the outline follows almost fully…
    const near = result.points[knotIdx + 8];
    expect(near.y).toBeGreaterThan(30);
    // …farther out (just beyond the baked span) the pull fades but persists.
    const far = result.points[knotIdx + 16];
    expect(far.y).toBeGreaterThan(10);
    expect(far.y).toBeLessThan(near.y);
    // Beyond the region nothing moves.
    const beyond = result.points[knotIdx + 50];
    expect(beyond).toEqual(resampled[(knotIdx + 50) % resampled.length]);
  });

  it('moves the anchors and keeps them locatable for later edits', () => {
    const points = denseSquare();
    const knot = buildInsertedKnot(points[24], points[25], { x: 49, y: 0 });
    const resampled = resampleKnotSpan(points, knot);
    const result = deformOutlineRegion(resampled, knot, { x: 50, y: 40 }, WIDE_RADIUS);
    expect(result.anchorA.y).toBeGreaterThan(10);
    expect(result.anchorB.y).toBeGreaterThan(10);
    // The displaced anchors exist in the result and resolve to the SAME indices,
    // so a subsequent handle drag (resampleKnotSpan) still works.
    const iA = findNear(result.points, result.anchorA.x, result.anchorA.y);
    const iB = findNear(result.points, result.anchorB.x, result.anchorB.y);
    expect(iA).toBe(24);
    expect(iB).toBe(24 + 2 * SAMPLES_PER_SEGMENT);
    expect(iB).toBeGreaterThan(iA);
  });

  it('is a no-op when the knot does not move', () => {
    const points = denseSquare();
    const knot = buildInsertedKnot(points[24], points[25], { x: 50, y: 0 });
    const resampled = resampleKnotSpan(points, knot);
    const result = deformOutlineRegion(resampled, knot, { x: 50, y: 0 }, 32);
    expect(result.points).toBe(resampled);
    expect(result.anchorA).toEqual(knot.anchorA);
    expect(result.anchorB).toEqual(knot.anchorB);
  });

  it('handles a knot on the closing edge (wrap-around)', () => {
    const points = denseSquare();
    // Closing edge: (0,100) → (0,0) = last point → first point.
    const knot = buildInsertedKnot(points[points.length - 1], points[0], { x: 0, y: 50 });
    const resampled = resampleKnotSpan(points, knot);
    const result = deformOutlineRegion(resampled, knot, { x: 30, y: 50 }, 32);
    const knotIdx = findNear(result.points, 30, 50);
    expect(knotIdx).toBeGreaterThanOrEqual(0);
    const near = result.points[(knotIdx + 8) % result.points.length];
    expect(near.x).toBeGreaterThan(15);
  });
});

describe('deformOutlineRegionByDelta (distort-style handle drag)', () => {
  it('pulls the neighborhood by the handle delta and re-bakes the tangent', () => {
    const points = denseSquare();
    const knot = buildInsertedKnot(points[24], points[25], { x: 49, y: 0 }, 24);
    const resampled = resampleKnotSpan(points, knot);
    const knotIdx = 24 + SAMPLES_PER_SEGMENT;
    const anchorBIdx = 24 + 2 * SAMPLES_PER_SEGMENT;
    expect(resampled[knotIdx]).toEqual({ x: 49, y: 0 });
    // The handle moved 30 units down (delta = (0,30)).
    const updated = { ...knot, handleIn: { x: knot.handleIn.x, y: knot.handleIn.y + 30 } };
    const result = deformOutlineRegionByDelta(resampled, knot, { x: 0, y: 30 }, WIDE_RADIUS, {
      ...updated,
      anchorA: knot.anchorA,
      anchorB: knot.anchorB,
    });
    // The knot's point follows the pull — it is the apex of the bump (the old
    // pinned knot left a sharp V-notch: the curve had to pass through the
    // unpulled knot while the falloff pulled its neighborhood).
    expect(result.point).toEqual({ x: 49, y: 30 });
    expect(result.points[knotIdx]).toEqual({ x: 49, y: 30 });
    // …the REGION around it is pulled down (distort-like): a sample beyond the
    // re-baked span moved by the falloff alone — proving the pull, not just a
    // local curve re-bake — and less than the anchor closer to the knot.
    const beyond = result.points[anchorBIdx + 10];
    expect(beyond.y).toBeGreaterThan(5);
    expect(beyond.y).toBeLessThan(result.points[anchorBIdx].y);
    // The bump stays SMOOTH: no sample between the anchors dips back toward
    // the original line (the V-notch had y ≈ 0 at the knot).
    expect(result.points[knotIdx - 8].y).toBeGreaterThan(10);
    expect(result.points[knotIdx + 8].y).toBeGreaterThan(10);
  });

  it('centers the pull on the baked knot even when the P→B half collapsed onto an anchor (P === B)', () => {
    // Insert ON an existing vertex: P === B collapses the P→B half; dedupe
    // merges the run into the knot sample at indexA + SAMPLES_PER_SEGMENT. A
    // span-midpoint center would sit half a span to the side — the structural
    // lookup must keep it ON the knot.
    const points = denseSquare();
    const knot = buildInsertedKnot(points[24], points[25], { x: 50, y: 0 });
    const resampled = resampleKnotSpan(points, knot);
    const knotIdx = 24 + SAMPLES_PER_SEGMENT;
    expect(resampled[knotIdx]).toEqual({ x: 50, y: 0 });
    const r = deformOutlineRegionByDelta(resampled, knot, { x: 0, y: 40 }, WIDE_RADIUS, knot);
    expect(r.points[knotIdx]).toEqual({ x: 50, y: 40 });
    // Anchor A (index 24) is SAMPLES_PER_SEGMENT samples from the knot →
    // falloff ≈ 0.57 → ~23. A center half a span off (midpoint formula) would
    // put it 20 samples out (falloff ≈ 0.88 → ~35) — visibly off-center.
    expect(r.points[24].y).toBeGreaterThan(15);
    expect(r.points[24].y).toBeLessThan(30);
  });

  it('re-bakes a fresh knot whose span runs forward near the array end (no OOB crash)', () => {
    // Insert on the left edge near the closing point: indexA = 195 < indexB =
    // 196, but indexA + SAMPLES_PER_SEGMENT*2 = 227 walks off the 200-sample
    // array — the old code read `displaced[227]` = undefined and crashed in
    // the re-bake (`anchorB.x` on undefined).
    const points = denseSquare();
    const knot = buildInsertedKnot(points[195], points[196], { x: 0, y: 9 });
    const r = deformOutlineRegionByDelta(points, knot, { x: 3, y: 0 }, 32, knot);
    // The span re-baked (outline grew by SPAN samples) and the anchors returned.
    expect(r.points.length).toBe(points.length + SPAN);
    expect(r.point).toEqual({ x: 3, y: 9 });
    // anchorA is the DISPLACED sample (d=1 from the region center → full pull);
    // anchorB sits at the region center (d=0) → untouched.
    expect(r.anchorA.x).toBeGreaterThan(2);
    expect(r.anchorA.y).toBe(10);
    expect(r.anchorB).toEqual(points[196]);
    // The knot's curve landed on the outline (the displaced knot is a sample).
    expect(findNear(r.points, 3, 9)).toBeGreaterThanOrEqual(0);
  });

  it('is a no-op when the handle does not move', () => {
    const points = denseSquare();
    const knot = buildInsertedKnot(points[24], points[25], { x: 50, y: 0 }, 24);
    const resampled = resampleKnotSpan(points, knot);
    const result = deformOutlineRegionByDelta(resampled, knot, { x: 0, y: 0 }, 32, knot);
    expect(result.points).toBe(resampled);
    expect(result.point).toEqual(knot.point);
    expect(result.anchorA).toEqual(knot.anchorA);
    expect(result.anchorB).toEqual(knot.anchorB);
  });

  it('measures the drag delta from the DISPLAYED handle position (no minArm shear)', () => {
    // Regression: the diamond sits at `extendHandle` (minArm from the knot)
    // while the real control point lies on the line. The old code computed the
    // delta from the REAL handle, leaking the minArm offset into the region
    // pull — the shape sheared sideways instead of bulging out like a distort
    // handle. The delta must come from the DISPLAYED position.
    const points = denseSquare();
    const knot = buildInsertedKnot(points[24], points[25], { x: 49, y: 0 }, 24);
    const resampled = resampleKnotSpan(points, knot);
    const minArm = 24;
    const fromDisplay = { x: knot.point.x + minArm, y: knot.point.y };
    const pos = { x: fromDisplay.x, y: fromDisplay.y - 30 };
    const dx = pos.x - fromDisplay.x;
    const dy = pos.y - fromDisplay.y;
    expect(dx).toBe(0);
    expect(dy).toBe(-30);
    const updated = { ...knot, handleOut: { x: knot.handleOut.x + dx, y: knot.handleOut.y + dy } };
    const r = deformOutlineRegionByDelta(resampled, knot, { x: dx, y: dy }, WIDE_RADIUS, {
      ...updated,
      anchorA: knot.anchorA,
      anchorB: knot.anchorB,
    });
    // Pure vertical pull: the displaced edge keeps its x — the old code sheared
    // it sideways by the minArm offset (~23px).
    for (let i = 0; i <= 23; i++) {
      const p = r.points[i];
      if (Math.abs(p.x - Math.round(p.x)) > 1e-9) {
        throw new Error(`edge sample ${i} sheared: x=${p.x}`);
      }
    }
    // The region bulges UP with smooth falloff; the knot follows the pull
    // (the re-bake passes through the displaced apex — no V-notch); a sample
    // far outside the region (original (100,100)) never moved.
    const knotIdx = 24 + SAMPLES_PER_SEGMENT;
    const anchorBIdx = 24 + 2 * SAMPLES_PER_SEGMENT;
    expect(r.points[24].y).toBeLessThan(-10);
    expect(r.points[16].y).toBeLessThan(-5);
    expect(r.points[16].y).toBeGreaterThan(r.points[24].y);
    expect(r.points[knotIdx]).toEqual({ x: 49, y: -30 });
    expect(r.points[anchorBIdx + 1].y).toBeLessThan(-10);
    expect(r.points[SPAN + 100]).toEqual({ x: 100, y: 100 });
  });
});

describe('deformOutlineRegionByDelta with pullRegion=false (distort-exact handle drag)', () => {
  it('pins the knot and bends the span through the moved handle (baked knot)', () => {
    const points = denseSquare();
    const knot = buildInsertedKnot(points[24], points[25], { x: 49, y: 0 }, 24);
    const resampled = resampleKnotSpan(points, knot);
    // Drag handleOut 30 units down.
    const updated = { ...knot, handleOut: { x: knot.handleOut.x, y: knot.handleOut.y + 30 } };
    const r = deformOutlineRegionByDelta(
      resampled,
      knot,
      { x: 0, y: 30 },
      32,
      { ...updated, anchorA: knot.anchorA, anchorB: knot.anchorB },
      false,
    );
    // The knot is PINNED — it does not follow the handle (distort behavior,
    // unlike the region-pull path which moves the knot with the drag).
    expect(r.point).toEqual({ x: 49, y: 0 });
    const knotIdx = findNear(r.points, 49, 0);
    expect(knotIdx).toBe(SAMPLES_PER_SEGMENT);
    // The span extended along the straight edge: the top-left corner is now
    // the span START (kept in the outline)…
    expect(r.points[0]).toEqual({ x: 0, y: 0 });
    // …the A→P half stays on the line (handleIn untouched, collinear)…
    for (let i = 1; i < knotIdx; i++) {
      expect(r.points[i].y).toBeCloseTo(0, 5);
    }
    // …and the P→B half bends toward the dragged handle.
    expect(maxBendUntilCorner(r.points, knotIdx + 1)).toBeGreaterThan(5);
    // The top-right corner is preserved as the span END and the right edge
    // below it is untouched.
    const corner = findNear(r.points, 100, 0);
    expect(corner).toBeGreaterThanOrEqual(0);
    expect(r.points[corner + 1]).toEqual({ x: 100, y: 2 });
    // No region pull: the far right edge never moved (distort handles only
    // re-bake the span; the silhouette beyond the span is untouched).
    expect(r.points[corner + 10]).toEqual({ x: 100, y: 20 });
  });

  it('bends the A→P half when handleIn is dragged (baked knot, pullRegion=false)', () => {
    // Mirror of the handleOut test above: dragging handleIn must bend the A→P
    // half exactly like handleOut bends the P→B half — the two sides of a
    // tangent handle are symmetric.
    const points = denseSquare();
    const knot = buildInsertedKnot(points[24], points[25], { x: 49, y: 0 }, 24);
    const resampled = resampleKnotSpan(points, knot);
    const updated = { ...knot, handleIn: { x: knot.handleIn.x, y: knot.handleIn.y + 30 } };
    const r = deformOutlineRegionByDelta(
      resampled,
      knot,
      { x: 0, y: 30 },
      32,
      { ...updated, anchorA: knot.anchorA, anchorB: knot.anchorB },
      false,
    );
    // The knot is pinned.
    expect(r.point).toEqual({ x: 49, y: 0 });
    const knotIdx = findNear(r.points, 49, 0);
    expect(knotIdx).toBe(SAMPLES_PER_SEGMENT);
    // The P→B half stays on the line (handleOut untouched, collinear).
    for (let i = knotIdx + 1; i < r.points.length; i++) {
      if (r.points[i].x === 100 && r.points[i].y === 0) break;
      expect(r.points[i].y).toBeCloseTo(0, 5);
    }
    // The A→P half bends toward the dragged handle.
    const maxBend = Math.max(...r.points.slice(1, knotIdx).map((p) => Math.abs(p.y)));
    expect(maxBend).toBeGreaterThan(5);
    // The corners are preserved as the span ends.
    expect(r.points[0]).toEqual({ x: 0, y: 0 });
    const corner = findNear(r.points, 100, 0);
    expect(corner).toBeGreaterThanOrEqual(0);
  });

  it('bends the A→P half for a fresh knot (never baked, pullRegion=false)', () => {
    const points = denseSquare();
    const knot = buildInsertedKnot(points[24], points[25], { x: 49, y: 0 }, 24);
    const updated = { ...knot, handleIn: { x: knot.handleIn.x, y: knot.handleIn.y + 30 } };
    const r = deformOutlineRegionByDelta(
      points,
      knot,
      { x: 0, y: 30 },
      32,
      { ...updated, anchorA: knot.anchorA, anchorB: knot.anchorB },
      false,
    );
    expect(r.point).toEqual({ x: 49, y: 0 });
    const knotIdx = findNear(r.points, 49, 0);
    expect(knotIdx).toBeGreaterThanOrEqual(0);
    for (let i = knotIdx + 1; i < r.points.length; i++) {
      if (r.points[i].x === 100 && r.points[i].y === 0) break;
      expect(r.points[i].y).toBeCloseTo(0, 5);
    }
    const maxBend = Math.max(...r.points.slice(1, knotIdx).map((p) => Math.abs(p.y)));
    expect(maxBend).toBeGreaterThan(5);
  });

  it('bends both halves on the PRODUCTION 4-point rectangle (sparse outline)', () => {
    // The production outline for a plain rectangle SVG is 4 points (no dense
    // sampling on straight edges). Both handle drags must still bend their half.
    const rect: Point[] = [
      { x: 0, y: 0 },
      { x: 100, y: 0 },
      { x: 100, y: 100 },
      { x: 0, y: 100 },
    ];
    const knot = buildInsertedKnot(rect[0], rect[1], { x: 50, y: 0 }, 24);
    const inUpdated = { ...knot, handleIn: { x: knot.handleIn.x, y: knot.handleIn.y + 30 } };
    const rIn = deformOutlineRegionByDelta(
      rect,
      knot,
      { x: 0, y: 30 },
      32,
      { ...inUpdated, anchorA: knot.anchorA, anchorB: knot.anchorB },
      false,
    );
    const inKnot = findNear(rIn.points, 50, 0);
    expect(inKnot).toBeGreaterThanOrEqual(0);
    expect(Math.max(...rIn.points.slice(1, inKnot).map((p) => Math.abs(p.y)))).toBeGreaterThan(5);
    const outUpdated = { ...knot, handleOut: { x: knot.handleOut.x, y: knot.handleOut.y + 30 } };
    const rOut = deformOutlineRegionByDelta(
      rect,
      knot,
      { x: 0, y: 30 },
      32,
      { ...outUpdated, anchorA: knot.anchorA, anchorB: knot.anchorB },
      false,
    );
    const outKnot = findNear(rOut.points, 50, 0);
    expect(outKnot).toBeGreaterThanOrEqual(0);
    let maxOut = 0;
    for (let i = outKnot + 1; i < rOut.points.length; i++) {
      maxOut = Math.max(maxOut, Math.abs(rOut.points[i].y));
      if (rOut.points[i].x === 100 && rOut.points[i].y === 0) break;
    }
    expect(maxOut).toBeGreaterThan(5);
  });

  it('bends a fresh knot’s span (never baked) along the straight edge', () => {
    const points = denseSquare();
    const knot = buildInsertedKnot(points[24], points[25], { x: 49, y: 0 }, 24);
    const updated = { ...knot, handleOut: { x: knot.handleOut.x, y: knot.handleOut.y + 30 } };
    const r = deformOutlineRegionByDelta(
      points,
      knot,
      { x: 0, y: 30 },
      32,
      { ...updated, anchorA: knot.anchorA, anchorB: knot.anchorB },
      false,
    );
    // Fresh knots have a 1-2 sample span — without the extension the re-bake
    // would bend nothing visible. The straight-run extension makes the P→B
    // half reach the corner, so the bend is real.
    expect(r.point).toEqual({ x: 49, y: 0 });
    expect(r.points[0]).toEqual({ x: 0, y: 0 });
    const knotIdx = findNear(r.points, 49, 0);
    expect(knotIdx).toBeGreaterThanOrEqual(0);
    expect(maxBendUntilCorner(r.points, knotIdx + 1)).toBeGreaterThan(5);
    expect(findNear(r.points, 100, 0)).toBeGreaterThanOrEqual(0);
  });

  it('extends a fresh knot near the array end without walking off the outline', () => {
    const points = denseSquare();
    const knot = buildInsertedKnot(points[195], points[196], { x: 0, y: 9 });
    const updated = { ...knot, handleOut: { x: knot.handleOut.x + 3, y: knot.handleOut.y } };
    const r = deformOutlineRegionByDelta(
      points,
      knot,
      { x: 3, y: 0 },
      32,
      { ...updated, anchorA: knot.anchorA, anchorB: knot.anchorB },
      false,
    );
    // The span extended BACKWARD up the left edge to the (0,100) corner
    // (index 150) and FORWARD to the last sample (0,2); the re-bake replaced
    // the 48 samples between those far anchors with SPAN samples.
    expect(r.anchorA).toEqual({ x: 0, y: 100 });
    expect(r.anchorB).toEqual({ x: 0, y: 2 });
    expect(r.points.length).toBe(points.length - 48 + SPAN);
    // The knot is pinned at its insert position and landed in the outline.
    expect(r.point).toEqual({ x: 0, y: 9 });
    expect(findNear(r.points, 0, 9)).toBeGreaterThanOrEqual(0);
    // The bottom-left corner (0,100) is the span start — kept in place.
    expect(r.points[150]).toEqual({ x: 0, y: 100 });
  });

  it('stays alive on the SECOND drag of the same knot (handleOut then handleIn)', () => {
    // The user's flow: drag one handle, release (outline re-baked + knot
    // re-synced), then drag the OTHER handle on the RESULT. The re-bake must
    // not freeze the second drag — both halves bend.
    const rect: Point[] = [
      { x: 0, y: 0 },
      { x: 100, y: 0 },
      { x: 100, y: 100 },
      { x: 0, y: 100 },
    ];
    const knot = buildInsertedKnot(rect[0], rect[1], { x: 50, y: 0 }, 24);
    // Drag 1: handleOut down by 30.
    const outUpdated = { ...knot, handleOut: { x: knot.handleOut.x, y: knot.handleOut.y + 30 } };
    const r1 = deformOutlineRegionByDelta(
      rect,
      knot,
      { x: 0, y: 30 },
      32,
      { ...outUpdated, anchorA: knot.anchorA, anchorB: knot.anchorB },
      false,
    );
    expect(r1.point).toEqual({ x: 50, y: 0 });
    // Re-sync like applyKnotUpdate does: the active knot keeps the updated
    // handles and the FAR anchors returned by the deform.
    const [synced] = syncKnotsToOutline(rect, r1.points, [{ ...outUpdated, ...r1 }], 0);
    // Drag 2: handleIn down by 30, against the outline + knot from drag 1.
    const inUpdated = { ...synced, handleIn: { x: synced.handleIn.x, y: synced.handleIn.y + 30 } };
    const r2 = deformOutlineRegionByDelta(
      r1.points,
      synced,
      { x: 0, y: 30 },
      32,
      { ...inUpdated, anchorA: synced.anchorA, anchorB: synced.anchorB },
      false,
    );
    // NOT frozen: the outline changed (the second re-bake replaced the first
    // span, keeping the same sample count).
    expect(r2.points).not.toBe(r1.points);
    expect(r2.points.length).toBe(r1.points.length);
    // The knot is still pinned on the line.
    expect(r2.point).toEqual({ x: 50, y: 0 });
    expect(findNear(r2.points, 50, 0)).toBeGreaterThanOrEqual(0);
    // The A→P half (dragged handleIn) bends visibly.
    const knotIdx = findNear(r2.points, 50, 0);
    expect(knotIdx).toBeGreaterThanOrEqual(0);
    const maxBendIn = Math.max(...r2.points.slice(1, knotIdx).map((p) => Math.abs(p.y)));
    expect(maxBendIn).toBeGreaterThan(5);
  });

  it('stays alive on the SECOND drag in the mirror order (handleIn then handleOut)', () => {
    const rect: Point[] = [
      { x: 0, y: 0 },
      { x: 100, y: 0 },
      { x: 100, y: 100 },
      { x: 0, y: 100 },
    ];
    const knot = buildInsertedKnot(rect[0], rect[1], { x: 50, y: 0 }, 24);
    const inUpdated = { ...knot, handleIn: { x: knot.handleIn.x, y: knot.handleIn.y + 30 } };
    const r1 = deformOutlineRegionByDelta(
      rect,
      knot,
      { x: 0, y: 30 },
      32,
      { ...inUpdated, anchorA: knot.anchorA, anchorB: knot.anchorB },
      false,
    );
    const [synced] = syncKnotsToOutline(rect, r1.points, [{ ...inUpdated, ...r1 }], 0);
    const outUpdated = {
      ...synced,
      handleOut: { x: synced.handleOut.x, y: synced.handleOut.y + 30 },
    };
    const r2 = deformOutlineRegionByDelta(
      r1.points,
      synced,
      { x: 0, y: 30 },
      32,
      { ...outUpdated, anchorA: synced.anchorA, anchorB: synced.anchorB },
      false,
    );
    expect(r2.points).not.toBe(r1.points);
    expect(r2.point).toEqual({ x: 50, y: 0 });
    // The P→B half (dragged handleOut) bends visibly on the second drag.
    const knotIdx = findNear(r2.points, 50, 0);
    expect(knotIdx).toBeGreaterThanOrEqual(0);
    let maxBendOut = 0;
    for (let i = knotIdx + 1; i < r2.points.length; i++) {
      maxBendOut = Math.max(maxBendOut, Math.abs(r2.points[i].y));
      if (r2.points[i].x === 100 && r2.points[i].y === 0) break;
    }
    expect(maxBendOut).toBeGreaterThan(5);
  });
});

describe('ensureKnotAnchorsOnOutline (stale anchors after a round-trip)', () => {
  it('returns the knot unchanged when the anchors are still on the outline', () => {
    const points = denseSquare();
    const knot = buildInsertedKnot(points[24], points[25], { x: 49, y: 0 }, 24);
    expect(ensureKnotAnchorsOnOutline(points, knot)).toBe(knot);
  });

  it('re-derives the anchors when they were dropped by a round-trip', () => {
    // A re-sampled outline no longer contains the knot's anchor coordinates —
    // the old re-bake returned the outline unchanged and the drag froze (the
    // diamond moved while the line stayed put).
    const points = denseSquare();
    const knot = buildInsertedKnot(points[24], points[25], { x: 49, y: 0 }, 24);
    // Round-trip: the outline is re-sampled, anchors (0,0)... gone? Keep the
    // shape but move the corner samples so the anchor coordinates vanish.
    const resampled = points.map((p) => ({ x: p.x + 0.001, y: p.y }));
    const anchored = ensureKnotAnchorsOnOutline(resampled, knot);
    expect(anchored).not.toBe(knot);
    // The re-derived anchors ARE on the current outline.
    expect(anchored.anchorA).toBeTruthy();
    expect(anchored.anchorB).toBeTruthy();
    const onA = resampled.some((p) => p.x === anchored.anchorA.x && p.y === anchored.anchorA.y);
    const onB = resampled.some((p) => p.x === anchored.anchorB.x && p.y === anchored.anchorB.y);
    expect(onA).toBe(true);
    expect(onB).toBe(true);
    // The knot keeps its handles (the drag continues from where it was).
    expect(anchored.handleIn).toEqual(knot.handleIn);
    expect(anchored.handleOut).toEqual(knot.handleOut);
    // A drag with the recovered anchors bends the line instead of freezing.
    const updated = {
      ...anchored,
      handleIn: { x: anchored.handleIn.x, y: anchored.handleIn.y + 30 },
    };
    const r = deformOutlineRegionByDelta(
      resampled,
      anchored,
      { x: 0, y: 30 },
      32,
      { ...updated, anchorA: anchored.anchorA, anchorB: anchored.anchorB },
      false,
    );
    expect(r.points).not.toBe(resampled);
    const knotIdx = findNear(r.points, 49 + 0.001, 0);
    expect(knotIdx).toBeGreaterThanOrEqual(0);
    const maxBendIn = Math.max(...r.points.slice(1, knotIdx).map((p) => Math.abs(p.y)));
    expect(maxBendIn).toBeGreaterThan(5);
  });
});

describe('syncKnotsToOutline (untouched knots stay glued to the line)', () => {
  function denseSquare(): Point[] {
    const pts: Point[] = [];
    for (let i = 0; i < 50; i++) pts.push({ x: i * 2, y: 0 });
    for (let i = 0; i < 50; i++) pts.push({ x: 100, y: i * 2 });
    for (let i = 0; i < 50; i++) pts.push({ x: 100 - i * 2, y: 100 });
    for (let i = 0; i < 50; i++) pts.push({ x: 0, y: 100 - i * 2 });
    return pts;
  }

  it('re-anchors a second knot onto the line after the first knot pulls the region', () => {
    const points = denseSquare();
    const knot1 = buildInsertedKnot(points[24], points[25], { x: 50, y: 0 });
    const once = resampleKnotSpan(points, knot1);
    // Second knot on the same (deformed) top edge, a few samples past the
    // first one (its span keeps clear of the region center).
    const knot2 = buildInsertedKnot(once[44], once[45], { x: 59, y: 0 });
    const twice = resampleKnotSpan(once, knot2);
    // Drag knot1 down: the region pull displaces the whole neighborhood,
    // including knot2's span (its point sits ~20 samples from the region
    // center → falloff ≈ 0.4 of the 40px pull).
    const result = deformOutlineRegion(twice, knot1, { x: 50, y: 40 }, 32);
    const knots = syncKnotsToOutline(twice, result.points, [knot1, knot2], 0);
    // The untouched knot2 followed the pull and is back ON the deformed line.
    expect(knots[1].point.y).toBeGreaterThan(10);
    expect(knots[1].anchorA.y).toBeGreaterThan(10);
    const reproj = projectOntoOutline(knots[1].point, result.points);
    expect(reproj).not.toBeNull();
    const reprojP = reproj ? reproj.point : { x: Number.NaN, y: Number.NaN };
    expect(Math.hypot(reprojP.x - knots[1].point.x, reprojP.y - knots[1].point.y)).toBeLessThan(
      0.5,
    );
    // The active knot is left exactly as provided.
    expect(knots[0]).toBe(knot1);
  });

  it('re-anchors untouched knots after a handle drag SPLICES the span (indices shift)', () => {
    // A distort-exact handle drag replaces the span and shrinks the outline —
    // every sample AFTER the span shifts index. Untouched knots must be
    // located by coordinate (their anchors keep their position), not by the
    // pre-drag index (which would point at a different sample and fling the
    // knot across the shape).
    const points = denseSquare();
    const knot1 = buildInsertedKnot(points[24], points[25], { x: 49, y: 0 }, 24);
    const once = resampleKnotSpan(points, knot1);
    // Second knot baked on the RIGHT edge: (100,18) → (100,20).
    const edgeIdx = findNear(once, 100, 18);
    const knot2 = buildInsertedKnot(once[edgeIdx], once[edgeIdx + 1], { x: 100, y: 19 });
    const twice = resampleKnotSpan(once, knot2);
    const updated = { ...knot1, handleOut: { x: knot1.handleOut.x, y: knot1.handleOut.y + 30 } };
    const r = deformOutlineRegionByDelta(
      twice,
      knot1,
      { x: 0, y: 30 },
      32,
      { ...updated, anchorA: knot1.anchorA, anchorB: knot1.anchorB },
      false,
    );
    const knots = syncKnotsToOutline(twice, r.points, [knot1, knot2], 0);
    // knot2 kept its exact anchors and point — glued to the right edge.
    expect(knots[1].anchorA).toEqual({ x: 100, y: 18 });
    expect(knots[1].anchorB).toEqual({ x: 100, y: 20 });
    expect(knots[1].point).toEqual({ x: 100, y: 19 });
    const reproj = projectOntoOutline(knots[1].point, r.points);
    expect(reproj).not.toBeNull();
    const reprojP = reproj ? reproj.point : { x: Number.NaN, y: Number.NaN };
    expect(Math.hypot(reprojP.x - knots[1].point.x, reprojP.y - knots[1].point.y)).toBeLessThan(
      0.5,
    );
    // The active knot is left exactly as provided.
    expect(knots[0]).toBe(knot1);
  });

  it('leaves a single knot untouched', () => {
    const points = denseSquare();
    const knot = buildInsertedKnot(points[24], points[25], { x: 50, y: 0 });
    const resampled = resampleKnotSpan(points, knot);
    const result = deformOutlineRegion(resampled, knot, { x: 50, y: 40 }, 32);
    const knots = syncKnotsToOutline(resampled, result.points, [knot], 0);
    expect(knots[0]).toBe(knot);
  });
});
