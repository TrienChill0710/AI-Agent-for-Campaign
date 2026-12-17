'use client';

import type Konva from 'konva';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Circle, Group, Line, RegularPolygon } from 'react-konva';

import {
  resetStageCursor,
  scaleWarpKnotCanvas,
} from '@/components/artwork/editor/chrome/canvasUtils';
import type { Point } from '@makeit-pod/core/shared/geometry/point';
import {
  cubicPointAt,
  lerpPoint,
} from '@makeit-pod/core/artwork/layers/text/warp/engine/knotEditMath';
import type {
  WrapEditBezierKnot,
  WrapOutlinePath,
} from '@makeit-pod/core/artwork/layers/text/warp/engine/types';
import { wrapDragState } from '@/lib/artwork/warpText/wrap/wrapDragState';
import { WARP_HANDLE_SHADOW } from '@/lib/artwork/warpText/warpHandleShadow';

const OUTLINE_COLOR = '#3b82f6';
const VERTEX_FILL = '#CCE3FD';
export const SAMPLES_PER_SEGMENT = 40;
const COLLINEAR_TOLERANCE = 0.25;
const CORNER_ANGLE = Math.PI / 4;

function distanceToSegment(p: Point, a: Point, b: Point): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len2 = dx * dx + dy * dy;
  if (len2 === 0) return Math.hypot(p.x - a.x, p.y - a.y);
  let t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}

export function distanceToOutline(p: Point, points: Point[]): number {
  let min = Number.POSITIVE_INFINITY;
  const n = points.length;
  for (let i = 0; i < n; i++) {
    const d = distanceToSegment(p, points[i], points[(i + 1) % n]);
    if (d < min) min = d;
  }
  return min;
}

export function projectOntoOutline(
  p: Point,
  points: Point[],
): { index: number; point: Point } | null {
  let bestT = 0;
  let bestIndex = 0;
  let bestDist = Number.POSITIVE_INFINITY;
  const n = points.length;
  for (let i = 0; i < n; i++) {
    const a = points[i];
    const b = points[(i + 1) % n];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len2 = dx * dx + dy * dy;
    if (len2 === 0) continue;
    let t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2;
    t = Math.max(0, Math.min(1, t));
    const proj = { x: a.x + t * dx, y: a.y + t * dy };
    const d = Math.hypot(p.x - proj.x, p.y - proj.y);
    if (d < bestDist) {
      bestDist = d;
      bestIndex = i;
      bestT = t;
    }
  }
  if (!Number.isFinite(bestDist)) return null;
  const a = points[bestIndex];
  const b = points[(bestIndex + 1) % n];
  return {
    index: bestIndex,
    point: { x: a.x + bestT * (b.x - a.x), y: a.y + bestT * (b.y - a.y) },
  };
}

export type BezierKnot = WrapEditBezierKnot;

export function buildInsertedKnot(a: Point, b: Point, p: Point, armLen = 0): BezierKnot {
  const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  const tx = (b.x - a.x) / len;
  const ty = (b.y - a.y) / len;
  const dIn = armLen > 0 ? armLen : Math.min(Math.hypot(p.x - a.x, p.y - a.y), len / 3);
  const dOut = armLen > 0 ? armLen : Math.min(Math.hypot(b.x - p.x, b.y - p.y), len / 3);
  return {
    anchorA: { ...a },
    anchorB: { ...b },
    point: { ...p },
    handleIn: { x: p.x - tx * dIn, y: p.y - ty * dIn },
    handleOut: { x: p.x + tx * dOut, y: p.y + ty * dOut },
  };
}

function extendHandle(point: Point, handle: Point, minArm: number): Point {
  const dx = handle.x - point.x;
  const dy = handle.y - point.y;
  const dist = Math.hypot(dx, dy);
  if (dist >= minArm || dist === 0) return handle;
  return { x: point.x + (dx / dist) * minArm, y: point.y + (dy / dist) * minArm };
}

export function ensureKnotAnchorsOnOutline(points: Point[], knot: BezierKnot): BezierKnot {
  const hasA = points.some((p) => p.x === knot.anchorA.x && p.y === knot.anchorA.y);
  const hasB = points.some((p) => p.x === knot.anchorB.x && p.y === knot.anchorB.y);
  if (hasA && hasB) return knot;
  const hit = projectOntoOutline(knot.point, points);
  if (!hit) return knot;
  const a = points[hit.index];
  const b = points[(hit.index + 1) % points.length];
  if (!a || !b) return knot;
  return { ...knot, anchorA: a, anchorB: b };
}

function lastIndexOf(points: Point[], p: Point): number {
  let idx = -1;
  for (let i = 0; i < points.length; i++) {
    if (points[i].x === p.x && points[i].y === p.y) idx = i;
  }
  return idx;
}

function falloffWeight(t: number): number {
  const u = 1 - t * t;
  return u * u;
}

function dedupeConsecutive(points: Point[]): Point[] {
  const out: Point[] = [];
  for (const p of points) {
    const last = out[out.length - 1];
    if (last && last.x === p.x && last.y === p.y) continue;
    out.push(p);
  }
  const first = out[0];
  const last = out[out.length - 1];
  if (out.length > 3 && first && last && first.x === last.x && first.y === last.y) out.pop();
  return out;
}

function spliceSpan(points: Point[], indexA: number, indexB: number, span: Point[]): Point[] {
  const next = points.slice();
  if (indexA < indexB) {
    next.splice(indexA + 1, indexB - indexA - 1, ...span);
    return next;
  }
  const rotated = next.slice(indexB).concat(next.slice(0, indexB));
  const aIdx = indexA - indexB;
  rotated.splice(aIdx + 1, rotated.length - aIdx - 1, ...span);
  const tail = rotated.length - indexB;
  return rotated.slice(tail).concat(rotated.slice(0, tail));
}

export function resampleKnotSpan(points: Point[], knot: BezierKnot): Point[] {
  const indexA = lastIndexOf(points, knot.anchorA);
  const indexB = lastIndexOf(points, knot.anchorB);
  if (indexA < 0 || indexB < 0 || indexA === indexB) return points;
  const a = points[indexA];
  const b = points[indexB];
  const p = knot.point;
  const p1A = lerpPoint(a, p, 1 / 2);
  const p2A = knot.handleIn;
  const p1B = knot.handleOut;
  const p2B = lerpPoint(p, b, 1 / 2);
  const span: Point[] = [];
  for (let i = 1; i < SAMPLES_PER_SEGMENT; i++) {
    span.push(cubicPointAt(a, p1A, p2A, p, i / SAMPLES_PER_SEGMENT));
  }
  span.push(p);
  for (let i = 1; i < SAMPLES_PER_SEGMENT; i++) {
    span.push(cubicPointAt(p, p1B, p2B, b, i / SAMPLES_PER_SEGMENT));
  }
  return dedupeConsecutive(spliceSpan(points, indexA, indexB, span));
}

function cornerAt(points: Point[], i: number): boolean {
  const n = points.length;
  const cur = points[i];
  const prev = points[(i - 1 + n) % n];
  const next = points[(i + 1) % n];
  const inAngle = Math.atan2(cur.y - prev.y, cur.x - prev.x);
  const outAngle = Math.atan2(next.y - cur.y, next.x - cur.x);
  let diff = Math.abs(inAngle - outAngle);
  if (diff > Math.PI) diff = Math.PI * 2 - diff;
  return diff > CORNER_ANGLE;
}

function distanceToLine(p: Point, a: Point, b: Point): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len2 = dx * dx + dy * dy;
  if (len2 === 0) return Math.hypot(p.x - a.x, p.y - a.y);
  return Math.abs((p.y - a.y) * dx - (p.x - a.x) * dy) / Math.sqrt(len2);
}

function extendSpanBackward(points: Point[], indexA: number, indexB: number): number {
  const a = points[indexA];
  const b = points[indexB];
  const cap = Math.max(0, indexA - SAMPLES_PER_SEGMENT * 2);
  let end = indexA;
  for (let i = indexA - 1; i >= cap; i--) {
    if (distanceToLine(points[i], a, b) > COLLINEAR_TOLERANCE) break;
    end = i;
    if (i === 0) break;
    if (cornerAt(points, i)) break;
  }
  return end;
}

function extendSpanForward(points: Point[], indexA: number, indexB: number): number {
  const a = points[indexA];
  const b = points[indexB];
  const cap = Math.min(points.length - 1, indexB + SAMPLES_PER_SEGMENT * 2);
  let end = indexB;
  for (let i = indexB + 1; i <= cap; i++) {
    if (distanceToLine(points[i], a, b) > COLLINEAR_TOLERANCE) break;
    end = i;
    if (i === points.length - 1) break;
    if (cornerAt(points, i)) break;
  }
  return end;
}

function closestIndex(target: Point, points: Point[]): number {
  let best = -1;
  let bestD = Number.POSITIVE_INFINITY;
  for (let i = 0; i < points.length; i++) {
    const d = Math.hypot(points[i].x - target.x, points[i].y - target.y);
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  }
  return best;
}

function findAdjacentCorners(knots: WrapEditBezierKnot[], index: number) {
  let cornerA: WrapEditBezierKnot | null = null;
  let cornerB: WrapEditBezierKnot | null = null;
  for (let i = index - 1; i >= 0; i--) {
    if (knots[i]?.isCorner) {
      cornerA = knots[i];
      break;
    }
  }
  for (let i = index + 1; i < knots.length; i++) {
    if (knots[i]?.isCorner) {
      cornerB = knots[i];
      break;
    }
  }
  return { cornerA, cornerB };
}

function displaceBetweenCorners(
  points: Point[],
  cornerAIdx: number,
  cornerBIdx: number,
  knotIdx: number,
  dx: number,
  dy: number,
): Point[] {
  const n = points.length;
  const cum: number[] = [0];
  let i = cornerAIdx;
  while (i !== cornerBIdx) {
    const next = (i + 1) % n;
    cum.push(
      cum[cum.length - 1] + Math.hypot(points[next].x - points[i].x, points[next].y - points[i].y),
    );
    i = next;
  }
  const total = cum[cum.length - 1] ?? 0;
  let knotDist = 0;
  i = cornerAIdx;
  while (i !== knotIdx && i !== cornerBIdx) {
    const next = (i + 1) % n;
    knotDist += Math.hypot(points[next].x - points[i].x, points[next].y - points[i].y);
    i = next;
  }
  const displaced = points.map((p) => ({ x: p.x, y: p.y }));
  i = cornerAIdx;
  let step = 0;
  while (i !== cornerBIdx) {
    const distFromA = cum[step] ?? 0;
    let t: number;
    if (distFromA <= knotDist) t = knotDist > 0 ? 1 - distFromA / knotDist : 0;
    else {
      const d = distFromA - knotDist;
      const d2 = total - knotDist;
      t = d2 > 0 ? d / d2 : 0;
    }
    const w = falloffWeight(t);
    if (i !== cornerAIdx && i !== cornerBIdx) {
      displaced[i] = { x: points[i].x + dx * w, y: points[i].y + dy * w };
    }
    i = (i + 1) % n;
    step++;
  }
  return displaced;
}

export function deformOutlineRegion(
  points: Point[],
  knot: BezierKnot,
  target: Point,
  radius: number,
): { points: Point[]; point: Point; anchorA: Point; anchorB: Point } {
  const dx = target.x - knot.point.x;
  const dy = target.y - knot.point.y;
  return deformOutlineRegionByDelta(points, knot, { x: dx, y: dy }, radius, {
    ...knot,
    point: target,
    handleIn: { x: knot.handleIn.x + dx, y: knot.handleIn.y + dy },
    handleOut: { x: knot.handleOut.x + dx, y: knot.handleOut.y + dy },
  });
}

export function deformOutlineRegionByDelta(
  points: Point[],
  knot: BezierKnot,
  delta: Point,
  radius: number,
  reBake: BezierKnot = knot,
  pullRegion = true,
): { points: Point[]; point: Point; anchorA: Point; anchorB: Point } {
  const n = points.length;
  const indexA = lastIndexOf(points, knot.anchorA);
  const indexB = lastIndexOf(points, knot.anchorB);
  if (indexA < 0 || indexB < 0 || indexA === indexB) {
    return { points, point: knot.point, anchorA: knot.anchorA, anchorB: knot.anchorB };
  }
  const { x: dx, y: dy } = delta;
  if (dx === 0 && dy === 0) {
    return { points, point: knot.point, anchorA: knot.anchorA, anchorB: knot.anchorB };
  }
  if (!pullRegion) {
    const farA = extendSpanBackward(points, indexA, indexB);
    const farB = extendSpanForward(points, indexA, indexB);
    const anchorA = points[farA];
    const anchorB = points[farB];
    const carried: BezierKnot = { ...reBake, point: knot.point, anchorA, anchorB };
    return {
      points: resampleKnotSpan(points, carried),
      point: knot.point,
      anchorA,
      anchorB,
    };
  }
  let knotIndex = -1;
  const windowLen = (indexB - indexA + n) % n;
  for (let d = 0; d <= windowLen; d++) {
    const idx = (indexA + d) % n;
    if (points[idx].x === knot.point.x && points[idx].y === knot.point.y) {
      knotIndex = idx;
      break;
    }
  }
  if (knotIndex < 0) {
    knotIndex =
      indexA < indexB
        ? indexA + Math.round((indexB - indexA) / 2)
        : (indexA + Math.round((n - indexA + indexB) / 2)) % n;
  }
  const displaced = points.map((p) => ({ x: p.x, y: p.y }));
  const R = Math.max(1, Math.floor(radius));
  for (let d = 1; d <= R; d++) {
    const w = falloffWeight(d / (R + 1));
    const left = (knotIndex - d + n) % n;
    const right = (knotIndex + d) % n;
    displaced[left] = { x: displaced[left].x + dx * w, y: displaced[left].y + dy * w };
    displaced[right] = { x: displaced[right].x + dx * w, y: displaced[right].y + dy * w };
  }
  const anchorA = displaced[indexA];
  const afterSpan = displaced[indexA + SAMPLES_PER_SEGMENT * 2];
  const anchorB =
    indexA < indexB ? (afterSpan ?? displaced[indexB] ?? displaced[indexA]) : displaced[indexB];
  const carried: BezierKnot = {
    ...reBake,
    point: { x: knot.point.x + dx, y: knot.point.y + dy },
    anchorA,
    anchorB,
  };
  return {
    points: resampleKnotSpan(displaced, carried),
    point: carried.point,
    anchorA,
    anchorB,
  };
}

function projectOntoSegment(p: Point, a: Point, b: Point): Point {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len2 = dx * dx + dy * dy;
  if (len2 === 0) return a;
  let t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  return { x: a.x + t * dx, y: a.y + t * dy };
}

export function syncKnotsToOutline(
  base: Point[],
  outline: Point[],
  knots: BezierKnot[],
  activeIndex: number,
): BezierKnot[] {
  if (knots.length <= 1) return knots;
  return knots.map((k, i) => {
    if (i === activeIndex) return k;
    const iA = lastIndexOf(base, k.anchorA);
    const iB = lastIndexOf(base, k.anchorB);
    if (iA < 0 || iB < 0 || iA === iB) return k;
    const aIdx = lastIndexOf(outline, k.anchorA);
    const bIdx = lastIndexOf(outline, k.anchorB);
    const nextA = aIdx >= 0 ? outline[aIdx] : outline[iA];
    const nextB = bIdx >= 0 ? outline[bIdx] : outline[iB];
    if (!nextA || !nextB) return k;
    const bakedIdx = (iA + SAMPLES_PER_SEGMENT) % base.length;
    const bakedSample = base[bakedIdx];
    const baked = bakedSample && bakedSample.x === k.point.x && bakedSample.y === k.point.y;
    const point = baked
      ? (locatePoint(outline, k.point) ??
        outline[(iA + SAMPLES_PER_SEGMENT) % outline.length] ??
        k.point)
      : projectOntoSegment(k.point, nextA, nextB);
    return { ...k, anchorA: nextA, anchorB: nextB, point };
  });
}

function locatePoint(points: Point[], p: Point): Point | undefined {
  const idx = lastIndexOf(points, p);
  return idx >= 0 ? points[idx] : undefined;
}

function walkAlongOutline(
  points: Point[],
  start: Point,
  distance: number,
  direction: 1 | -1,
): Point {
  if (points.length < 2 || distance <= 0) return start;
  let startIdx = -1;
  let minDist = Number.POSITIVE_INFINITY;
  for (let i = 0; i < points.length; i++) {
    const d = Math.hypot(points[i].x - start.x, points[i].y - start.y);
    if (d < minDist) {
      minDist = d;
      startIdx = i;
    }
  }
  if (startIdx < 0) return start;
  const n = points.length;
  let remaining = distance;
  let currentIdx = startIdx;
  while (remaining > 0) {
    const nextIdx = direction === 1 ? (currentIdx + 1) % n : (currentIdx - 1 + n) % n;
    if (nextIdx === startIdx && remaining > distance) break;
    const cur = points[currentIdx];
    const next = points[nextIdx];
    const segLen = Math.hypot(next.x - cur.x, next.y - cur.y);
    if (segLen === 0) {
      currentIdx = nextIdx;
      continue;
    }
    if (remaining <= segLen) {
      const t = remaining / segLen;
      return { x: cur.x + (next.x - cur.x) * t, y: cur.y + (next.y - cur.y) * t };
    }
    remaining -= segLen;
    currentIdx = nextIdx;
  }
  return points[currentIdx];
}

function handleOf(knot: BezierKnot, which: 'in' | 'out'): Point {
  return which === 'in' ? knot.handleIn : knot.handleOut;
}

function handleKey(index: number, which: 'in' | 'out'): string {
  return `${index}:${which}`;
}

function regionRadius(points: Point[]): number {
  return Math.max(32, Math.min(120, Math.round(points.length * 0.08)));
}

interface WrapShapeOutlineHandlesProps {
  outline: WrapOutlinePath;
  editKnots?: WrapEditBezierKnot[];
  showHandles?: boolean;
  layerId?: string;
  onOutlineCommit?: (next: WrapOutlinePath) => void;
  onEditKnotsCommit?: (next: WrapEditBezierKnot[]) => void;
  onDragEndCommit?: (next: WrapOutlinePath, knots: WrapEditBezierKnot[]) => void;
  zoom?: number;
}

export function WrapShapeOutlineHandles({
  outline,
  editKnots,
  showHandles = false,
  layerId,
  onOutlineCommit,
  onEditKnotsCommit,
  onDragEndCommit,
  zoom = 1,
}: WrapShapeOutlineHandlesProps): React.ReactElement {
  const zz = Math.max(zoom, 0.0001);
  const outlineWidth = useMemo(() => {
    const xs = outline.points.map((p) => p.x);
    return Math.max(1, Math.max(...xs) - Math.min(...xs));
  }, [outline]);
  const knotRadius = useMemo(() => scaleWarpKnotCanvas(6, zz), [zz]);
  const handleRadius = useMemo(() => scaleWarpKnotCanvas(4.5, zz), [zz]);
  const strokeWidth = useMemo(() => scaleWarpKnotCanvas(1.5, zz, 1.2, 2), [zz]);
  const minArm = useMemo(() => scaleWarpKnotCanvas(24, zz), [zz]);

  const [displayOutline, setDisplayOutline] = useState<WrapOutlinePath>(outline);
  const [knots, setKnots] = useState<WrapEditBezierKnot[]>(editKnots ?? []);
  const [selectedKnot, setSelectedKnot] = useState<number | null>(null);
  const [liveDragPos, setLiveDragPos] = useState<Record<string, Point>>({});
  const liveDragPosRef = useRef<Record<string, Point>>({});
  const dragSessionRef = useRef<{
    index: number;
    which: 'in' | 'out';
    prevPos: Point;
  } | null>(null);
  const groupRef = useRef<Konva.Group | null>(null);
  const commitRef = useRef(onOutlineCommit);
  commitRef.current = onOutlineCommit;
  const knotsCommitRef = useRef(onEditKnotsCommit);
  knotsCommitRef.current = onEditKnotsCommit;
  const dragEndCommitRef = useRef(onDragEndCommit);
  dragEndCommitRef.current = onDragEndCommit;
  const layerIdRef = useRef(layerId);
  layerIdRef.current = layerId;
  const outlineRef = useRef(displayOutline);
  outlineRef.current = displayOutline;
  const knotsRef = useRef(knots);
  knotsRef.current = knots;
  const lastCommittedRef = useRef<WrapOutlinePath | null>(null);
  const prevOutlineRef = useRef<WrapOutlinePath>(outline);
  const cornerStartRef = useRef<Point | null>(null);
  const mainDragBaseRef = useRef<WrapOutlinePath | null>(null);
  const mainKnotStartRef = useRef<Point | null>(null);
  const mainHandlesStartRef = useRef<{ handleIn: Point; handleOut: Point } | null>(null);
  const mainKnotIdxRef = useRef<number>(-1);
  const handleKnotIdxRef = useRef<number>(-1);

  const isCompound = (displayOutline.subPaths?.length ?? 0) > 1;

  useEffect(() => {
    setDisplayOutline(outline);
    if (outline !== prevOutlineRef.current && outline !== lastCommittedRef.current) {
      setKnots(editKnots ?? []);
      setSelectedKnot(null);
      setLiveDragPos({});
      liveDragPosRef.current = {};
    }
    lastCommittedRef.current = null;
    prevOutlineRef.current = outline;
  }, [outline, editKnots]);

  useEffect(() => {
    if (!showHandles) wrapDragState.previewOutline = null;
  }, [showHandles]);

  const handleOutlineDblClick = (e: Konva.KonvaEventObject<MouseEvent>) => {
    if (isCompound) return;
    const stage = e.target?.getStage?.() ?? groupRef.current?.getStage();
    if (!stage) return;
    const ptr = stage.getPointerPosition();
    if (!ptr) return;
    const group = groupRef.current;
    if (!group) return;
    const transform = group.getAbsoluteTransform().copy().invert();
    const local = transform.point(ptr);
    const hit = projectOntoOutline(local, outlineRef.current.points);
    if (!hit) return;
    const dist = distanceToOutline(local, outlineRef.current.points);
    const hitWidth = scaleWarpKnotCanvas(14, zz);
    if (dist > hitWidth) return;
    e.cancelBubble = true;
    const points = outlineRef.current.points;
    const a = points[hit.index];
    const b = points[(hit.index + 1) % points.length];
    if (!a || !b) return;
    const CORNER_OFFSET = Math.max(50, outlineWidth * 0.25);
    const mainKnot = buildInsertedKnot(a, b, hit.point, minArm);
    const cornerAPoint = walkAlongOutline(points, hit.point, CORNER_OFFSET, -1);
    const cornerBPoint = walkAlongOutline(points, hit.point, CORNER_OFFSET, 1);
    const cornerA = { ...buildInsertedKnot(a, b, cornerAPoint, minArm * 0.6), isCorner: true };
    const cornerB = { ...buildInsertedKnot(a, b, cornerBPoint, minArm * 0.6), isCorner: true };
    const nextKnots = [...knotsRef.current, cornerA, mainKnot, cornerB];
    setKnots(nextKnots);
    setSelectedKnot(nextKnots.length - 2);
    if (knotsCommitRef.current) knotsCommitRef.current(nextKnots);
  };

  const pushPreview = (next: WrapOutlinePath) => {
    wrapDragState.previewOutline = next;
    wrapDragState.fastPathCallback?.();
    groupRef.current?.getLayer()?.batchDraw();
  };

  const applyKnotUpdate = (index: number, updated: WrapEditBezierKnot, points?: Point[]) => {
    const base = outlineRef.current;
    const nextOutline = {
      ...base,
      points: points ?? resampleKnotSpan(base.points, updated),
    };
    setKnots((prev) =>
      syncKnotsToOutline(
        base.points,
        nextOutline.points,
        prev.map((k, i) => (i === index ? updated : k)),
        index,
      ),
    );
    setDisplayOutline(nextOutline);
    pushPreview(nextOutline);
  };

  const handleKnotDragStart = (index: number, knot: WrapEditBezierKnot) => {
    wrapDragState.active = true;
    wrapDragState.activeLayerId = layerIdRef.current ?? null;
    wrapDragState.justDragged = false;
    if (knot.isCorner) {
      cornerStartRef.current = { x: knot.point.x, y: knot.point.y };
    } else {
      setSelectedKnot(index);
      cornerStartRef.current = null;
      mainDragBaseRef.current = {
        ...outlineRef.current,
        points: outlineRef.current.points.map((p) => ({ x: p.x, y: p.y })),
      };
      mainKnotStartRef.current = { x: knot.point.x, y: knot.point.y };
      mainHandlesStartRef.current = {
        handleIn: { x: knot.handleIn.x, y: knot.handleIn.y },
        handleOut: { x: knot.handleOut.x, y: knot.handleOut.y },
      };
      mainKnotIdxRef.current = closestIndex(knot.point, outlineRef.current.points);
    }
  };

  const handleKnotDragEnd = () => {
    wrapDragState.active = false;
    wrapDragState.activeLayerId = null;
    wrapDragState.justDragged = true;
    wrapDragState.previewOutline = null;
    wrapDragState.previewBounds = null;
    wrapDragState.liveGeometry = null;
    cornerStartRef.current = null;
    mainDragBaseRef.current = null;
    mainKnotStartRef.current = null;
    mainHandlesStartRef.current = null;
    mainKnotIdxRef.current = -1;
    handleKnotIdxRef.current = -1;
    const next = outlineRef.current;
    lastCommittedRef.current = next;
    if (dragEndCommitRef.current) dragEndCommitRef.current(next, knotsRef.current);
    else if (commitRef.current) commitRef.current(next);
  };

  const handleKnotDragMove = (index: number, knot: WrapEditBezierKnot, pos: Point): boolean => {
    if (knot.isCorner) {
      const base = outlineRef.current;
      const hit = projectOntoOutline(pos, base.points);
      if (!hit) return false;
      const cornerStart = cornerStartRef.current;
      const currentKnots = knotsRef.current;
      const mainKnot = knot.isCorner
        ? index > 0
          ? currentKnots[index - 1]
          : currentKnots[index + 1]
        : null;
      if (mainKnot && !mainKnot.isCorner) {
        const minGap = scaleWarpKnotCanvas(5, zz);
        const distToMain = Math.hypot(
          hit.point.x - mainKnot.point.x,
          hit.point.y - mainKnot.point.y,
        );
        if (distToMain < minGap) return false;
      }
      if (mainKnot && !mainKnot.isCorner && cornerStart) {
        const pts = base.points;
        const n = pts.length;
        const mainIdx = closestIndex(mainKnot.point, pts);
        const newIdx = hit.index;
        const cwArc = (a: number, b: number): number => {
          let d = 0;
          let j = a;
          while (j !== b) {
            const nx = (j + 1) % n;
            d += Math.hypot(pts[nx].x - pts[j].x, pts[nx].y - pts[j].y);
            j = nx;
          }
          return d;
        };
        let perimeter = 0;
        for (let j = 0; j < n; j++) {
          const nx = (j + 1) % n;
          perimeter += Math.hypot(pts[nx].x - pts[j].x, pts[nx].y - pts[j].y);
        }
        const isBefore = index < currentKnots.indexOf(mainKnot);
        if (isBefore) {
          if (perimeter - cwArc(mainIdx, newIdx) > perimeter / 2) return false;
        } else if (cwArc(mainIdx, newIdx) > perimeter / 2) return false;
      }
      const a = base.points[hit.index];
      const b = base.points[(hit.index + 1) % base.points.length];
      if (!a || !b) return false;
      const updated = buildInsertedKnot(a, b, hit.point, minArm * 0.6);
      setKnots((prev) => prev.map((k, i) => (i === index ? { ...updated, isCorner: true } : k)));
      return true;
    }

    const base = mainDragBaseRef.current ?? outlineRef.current;
    const currentKnots = knotsRef.current;
    const { cornerA, cornerB } = findAdjacentCorners(currentKnots, index);
    const knotStart = mainKnotStartRef.current ?? knot.point;
    const dx = pos.x - knotStart.x;
    const dy = pos.y - knotStart.y;
    if (dx === 0 && dy === 0) return true;
    const anchored = ensureKnotAnchorsOnOutline(base.points, knot);
    if (cornerA && cornerB) {
      const cornerAIdx = closestIndex(cornerA.point, base.points);
      const cornerBIdx = closestIndex(cornerB.point, base.points);
      const knotIdx =
        mainKnotIdxRef.current >= 0
          ? mainKnotIdxRef.current
          : closestIndex(anchored.point, base.points);
      if (cornerAIdx >= 0 && cornerBIdx >= 0 && knotIdx >= 0) {
        const displaced = displaceBetweenCorners(
          base.points,
          cornerAIdx,
          cornerBIdx,
          knotIdx,
          dx,
          dy,
        );
        const n = base.points.length;
        const nextOutline = { ...base, points: displaced };
        setDisplayOutline(nextOutline);
        pushPreview(nextOutline);
        const knotPt = displaced[knotIdx] ?? pos;
        const prevPt = displaced[(knotIdx - 1 + n) % n];
        const nextPt = displaced[(knotIdx + 1) % n];
        const inDir = { x: knotPt.x - prevPt.x, y: knotPt.y - prevPt.y };
        const outDir = { x: nextPt.x - knotPt.x, y: nextPt.y - knotPt.y };
        const inLen = Math.hypot(inDir.x, inDir.y) || 1;
        const outLen = Math.hypot(outDir.x, outDir.y) || 1;
        const inNorm = { x: inDir.x / inLen, y: inDir.y / inLen };
        const outNorm = { x: outDir.x / outLen, y: outDir.y / outLen };
        const tanX = (inNorm.x + outNorm.x) / 2;
        const tanY = (inNorm.y + outNorm.y) / 2;
        const tanLen = Math.hypot(tanX, tanY) || 1;
        const handlesStart = mainHandlesStartRef.current ?? {
          handleIn: knot.handleIn,
          handleOut: knot.handleOut,
        };
        const origArmLen =
          (Math.hypot(
            handlesStart.handleIn.x - knotStart.x,
            handlesStart.handleIn.y - knotStart.y,
          ) +
            Math.hypot(
              handlesStart.handleOut.x - knotStart.x,
              handlesStart.handleOut.y - knotStart.y,
            )) /
          2;
        const armLen = Math.max(origArmLen, 5);
        const movedKnot = {
          ...knot,
          point: knotPt,
          handleIn: {
            x: knotPt.x - (tanX / tanLen) * armLen,
            y: knotPt.y - (tanY / tanLen) * armLen,
          },
          handleOut: {
            x: knotPt.x + (tanX / tanLen) * armLen,
            y: knotPt.y + (tanY / tanLen) * armLen,
          },
        };
        setKnots((prev) => prev.map((k, i) => (i === index ? movedKnot : k)));
        setLiveDragPos((prev) => {
          const next = { ...prev };
          delete next[handleKey(index, 'in')];
          delete next[handleKey(index, 'out')];
          return next;
        });
        return true;
      }
    }
    const radius = regionRadius(base.points);
    const { points, point, anchorA, anchorB } = deformOutlineRegion(
      base.points,
      anchored,
      pos,
      radius,
    );
    applyKnotUpdate(
      index,
      {
        ...knot,
        point,
        anchorA,
        anchorB,
        handleIn: { x: knot.handleIn.x + dx, y: knot.handleIn.y + dy },
        handleOut: { x: knot.handleOut.x + dx, y: knot.handleOut.y + dy },
      },
      points,
    );
    setLiveDragPos((prev) => {
      const next = { ...prev };
      delete next[handleKey(index, 'in')];
      delete next[handleKey(index, 'out')];
      return next;
    });
    return true;
  };

  const recordLivePos = (key: string, pos: Point) => {
    setLiveDragPos((prev) => ({ ...prev, [key]: pos }));
    liveDragPosRef.current = { ...liveDragPosRef.current, [key]: pos };
  };

  const handleHandleDragStart = (index: number, knot: WrapEditBezierKnot, which: 'in' | 'out') => {
    wrapDragState.active = true;
    wrapDragState.activeLayerId = layerIdRef.current ?? null;
    wrapDragState.justDragged = false;
    const display = extendHandle(knot.point, handleOf(knot, which), minArm);
    const prevPos = liveDragPosRef.current[handleKey(index, which)] ?? display;
    dragSessionRef.current = { index, which, prevPos };
    recordLivePos(handleKey(index, which), prevPos);
    handleKnotIdxRef.current = closestIndex(knot.point, outlineRef.current.points);
  };

  const handleHandleDragMove = (
    index: number,
    knot: WrapEditBezierKnot,
    which: 'in' | 'out',
    pos: Point,
  ) => {
    let session = dragSessionRef.current;
    const key = handleKey(index, which);
    if (!session || session.index !== index || session.which !== which) {
      dragSessionRef.current = {
        index,
        which,
        prevPos:
          liveDragPosRef.current[key] ?? extendHandle(knot.point, handleOf(knot, which), minArm),
      };
      session = dragSessionRef.current;
    }
    const dx = pos.x - session.prevPos.x;
    const dy = pos.y - session.prevPos.y;
    session.prevPos = pos;
    recordLivePos(key, pos);
    if (dx === 0 && dy === 0) return;
    const base = outlineRef.current;
    const currentKnots = knotsRef.current;
    const anchored = ensureKnotAnchorsOnOutline(base.points, knot);
    const updated =
      which === 'in'
        ? { ...anchored, handleIn: { x: anchored.handleIn.x + dx, y: anchored.handleIn.y + dy } }
        : {
            ...anchored,
            handleOut: { x: anchored.handleOut.x + dx, y: anchored.handleOut.y + dy },
          };
    const { cornerA, cornerB } = findAdjacentCorners(currentKnots, index);
    if (cornerA && cornerB) {
      const cornerAIdx = closestIndex(cornerA.point, base.points);
      const cornerBIdx = closestIndex(cornerB.point, base.points);
      const knotIdx =
        handleKnotIdxRef.current >= 0
          ? handleKnotIdxRef.current
          : closestIndex(updated.point, base.points);
      if (cornerAIdx >= 0 && cornerBIdx >= 0 && knotIdx >= 0) {
        const displaced = displaceBetweenCorners(
          base.points,
          cornerAIdx,
          cornerBIdx,
          knotIdx,
          dx,
          dy,
        );
        const nextOutline = { ...base, points: displaced };
        setDisplayOutline(nextOutline);
        pushPreview(nextOutline);
        setKnots((prev) => prev.map((k, i) => (i === index ? updated : k)));
        return;
      }
    }
    const radius = regionRadius(base.points);
    const { points, point, anchorA, anchorB } = deformOutlineRegionByDelta(
      base.points,
      anchored,
      { x: dx, y: dy },
      radius,
      { ...updated, anchorA: anchored.anchorA, anchorB: anchored.anchorB },
      false,
    );
    applyKnotUpdate(index, { ...updated, point, anchorA, anchorB }, points);
  };

  const handleHandleDragEnd = () => {
    dragSessionRef.current = null;
    handleKnotDragEnd();
  };

  const flatPoints = useMemo(() => {
    const pts: number[] = [];
    for (const p of displayOutline.points) pts.push(p.x, p.y);
    const first = displayOutline.points[0];
    if (first) pts.push(first.x, first.y);
    return pts;
  }, [displayOutline]);

  const subPathFlatPoints = useMemo(() => {
    const subPaths = displayOutline.subPaths;
    if (!subPaths || subPaths.length <= 1) return [];
    return subPaths.map((sp) => {
      const pts: number[] = [];
      for (const p of sp.points) pts.push(p.x, p.y);
      const first = sp.points[0];
      if (first) pts.push(first.x, first.y);
      return pts;
    });
  }, [displayOutline]);

  const dragCursorHandlers = {
    onMouseEnter: (e: { target: { getStage: () => Konva.Stage | null } }) => {
      const stage = e.target.getStage();
      if (stage?.container()) stage.container().style.cursor = 'move';
    },
    onMouseLeave: (e: { target: { getStage: () => Konva.Stage | null } }) => {
      const stage = e.target.getStage();
      resetStageCursor(stage);
    },
  };

  return (
    <Group
      ref={(node) => {
        groupRef.current = node;
      }}
    >
      {isCompound ? (
        subPathFlatPoints.map((pts, i) => (
          <Line
            key={i}
            points={pts}
            closed
            stroke={OUTLINE_COLOR}
            strokeWidth={strokeWidth}
            opacity={0.85}
            visible={showHandles}
            listening={false}
            hitStrokeWidth={scaleWarpKnotCanvas(14, zz)}
          />
        ))
      ) : (
        <Line
          points={flatPoints}
          closed
          stroke={OUTLINE_COLOR}
          strokeWidth={strokeWidth}
          opacity={0.85}
          visible={showHandles}
          listening={showHandles}
          hitStrokeWidth={scaleWarpKnotCanvas(14, zz)}
          onClick={() => setSelectedKnot(null)}
          onDblClick={handleOutlineDblClick}
        />
      )}
      {showHandles && !isCompound
        ? knots.map((knot, i) => {
            const selected = selectedKnot === i && !knot.isCorner;
            const renderOf = (which: 'in' | 'out') =>
              liveDragPos[handleKey(i, which)] ??
              extendHandle(knot.point, handleOf(knot, which), minArm);
            const inRender = renderOf('in');
            const outRender = renderOf('out');
            return (
              <Group key={i}>
                {selected ? (
                  <>
                    <Line
                      points={[
                        inRender.x,
                        inRender.y,
                        knot.point.x,
                        knot.point.y,
                        outRender.x,
                        outRender.y,
                      ]}
                      stroke={OUTLINE_COLOR}
                      strokeWidth={1}
                      opacity={0.55}
                      listening={false}
                    />
                    {(['in', 'out'] as const).map((which) => {
                      const render = renderOf(which);
                      return (
                        <RegularPolygon
                          key={which}
                          sides={4}
                          x={render.x}
                          y={render.y}
                          radius={handleRadius}
                          fill={VERTEX_FILL}
                          stroke={OUTLINE_COLOR}
                          strokeWidth={strokeWidth}
                          {...WARP_HANDLE_SHADOW}
                          shadowBlur={4}
                          shadowOffsetY={1}
                          draggable
                          onDragStart={() => handleHandleDragStart(i, knot, which)}
                          onDragMove={(e) => {
                            e.cancelBubble = true;
                            handleHandleDragMove(i, knot, which, {
                              x: e.target.x(),
                              y: e.target.y(),
                            });
                          }}
                          onDragEnd={handleHandleDragEnd}
                          {...dragCursorHandlers}
                        />
                      );
                    })}
                  </>
                ) : null}
                <Circle
                  x={knot.point.x}
                  y={knot.point.y}
                  radius={knot.isCorner ? knotRadius * 0.6 : knotRadius}
                  fill={knot.isCorner ? '#ffffff' : VERTEX_FILL}
                  stroke={OUTLINE_COLOR}
                  strokeWidth={strokeWidth}
                  {...WARP_HANDLE_SHADOW}
                  shadowBlur={4}
                  shadowOffsetY={1}
                  draggable
                  onClick={
                    knot.isCorner
                      ? undefined
                      : (e) => {
                          e.cancelBubble = true;
                          setSelectedKnot((cur) => (cur === i ? null : i));
                        }
                  }
                  onDragStart={(e) => {
                    e.cancelBubble = true;
                    handleKnotDragStart(i, knot);
                  }}
                  onDragMove={(e) => {
                    e.cancelBubble = true;
                    if (!handleKnotDragMove(i, knot, { x: e.target.x(), y: e.target.y() })) {
                      e.target.x(knot.point.x);
                      e.target.y(knot.point.y);
                    }
                  }}
                  onDragEnd={handleKnotDragEnd}
                  {...dragCursorHandlers}
                />
              </Group>
            );
          })
        : null}
    </Group>
  );
}
