'use client';

import type Konva from 'konva';
import KonvaDefault from 'konva';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Group } from 'react-konva';

import {
  resetStageCursor,
  scaleWarpKnotCanvas,
} from '@/components/artwork/editor/chrome/canvasUtils';
import { type Point, rotatePoint } from '@makeit-pod/core/shared/geometry/point';
import type {
  ArtworkTextWrapKnots,
  WrapExtraKnot,
} from '@makeit-pod/core/artwork/layers/text/warp/engine/types';
import {
  buildWrapEnvelope,
  sampleWrapEdge,
} from '@makeit-pod/core/artwork/layers/text/warp/engine/wrap/wrapGeometryTransform';
import { isWrapCornerIndex } from '@makeit-pod/core/artwork/layers/text/warp/engine/wrap/wrapTypes';
import { wrapDragState } from '@/lib/artwork/warpText/wrap/wrapDragState';
import { WARP_HANDLE_SHADOW } from '@/lib/artwork/warpText/warpHandleShadow';
import {
  clampKnotInChain,
  insertKnotIntoEdge,
  projectOntoPolyline,
  type EdgeChainItem,
} from '@makeit-pod/core/artwork/layers/text/warp/engine/knotEditMath';

const BASELINE_COLOR = '#3b82f6';
const HANDLE_FILL = '#CCE3FD';
const OUTLINE_SAMPLES = 240;

type WrapNodeKind =
  | { type: 'anchor'; index: number }
  | { type: 'in'; index: number }
  | { type: 'out'; index: number }
  | { type: 'extra'; id: string; part: 'point' | 'in' | 'out' };

interface WrapDragOrigin {
  kind: WrapNodeKind;
  pointerAbs: Point;
  originalVector: Point;
}

interface WrapWarpHandlesProps {
  knots: ArtworkTextWrapKnots;
  /** Display-frame user-inserted edge knots (resolveWrapExtras output). */
  extras?: WrapExtraKnot[];
  showHandles?: boolean;
  rotation?: number;
  flipX?: boolean;
  flipY?: boolean;
  layerId?: string;
  onKnotsCommit?: (next: ArtworkTextWrapKnots) => void;
  /** Drag-end commit for user-inserted edge knots. */
  onExtrasCommit?: (next: WrapExtraKnot[]) => void;
  /** One-commit insert: both the patched base knots AND the new edge knot in a
   * single undo step (the insert subdivides a cubic, so the shared mid anchor's
   * handle changes along with the new knot). */
  onInsertCommit?: (nextKnots: ArtworkTextWrapKnots, nextExtras: WrapExtraKnot[]) => void;
  /** Canvas zoom factor. Knot dims scale via `scaleWarpKnotCanvas` (clamped). */
  zoom?: number;
}

function getWrapVector(
  knots: ArtworkTextWrapKnots,
  extras: WrapExtraKnot[],
  kind: WrapNodeKind,
): Point {
  if (kind.type === 'extra') {
    const k = extras.find((e) => e.id === kind.id);
    if (!k) return { x: 0, y: 0 };
    if (kind.part === 'in') return k.handleIn;
    if (kind.part === 'out') return k.handleOut;
    return k.point;
  }
  const knot = knots[kind.index];
  switch (kind.type) {
    case 'anchor':
      return knot.point;
    case 'in':
      return knot.handleIn;
    case 'out':
      return knot.handleOut;
  }
}

/** Patch a single user-inserted knot after a drag move (display frame). Point
 * moves are clamped against the edge chain so knots can't cross their
 * neighbors; handle moves are raw offsets (no mirroring — each edge knot owns
 * its two arms independently, like distort's extra knots). */
function updateWrapExtras(
  extras: WrapExtraKnot[],
  kind: Extract<WrapNodeKind, { type: 'extra' }>,
  moved: Point,
  clampPoint: (id: string, moved: Point) => Point,
): WrapExtraKnot[] {
  return extras.map((k) => {
    if (k.id !== kind.id) return k;
    if (kind.part === 'in') return { ...k, handleIn: { ...moved } };
    if (kind.part === 'out') return { ...k, handleOut: { ...moved } };
    return { ...k, point: clampPoint(k.id, moved) };
  });
}

// Clone + patch a single node. Anchor moves are absolute; handle moves are the
// new relative offset from the (unchanged) anchor, mirroring the wave model.
function updateWrapKnots(
  knots: ArtworkTextWrapKnots,
  kind: WrapNodeKind,
  moved: Point,
): ArtworkTextWrapKnots {
  const next = knots.map((k) => ({
    point: { ...k.point },
    handleIn: { ...k.handleIn },
    handleOut: { ...k.handleOut },
  })) as ArtworkTextWrapKnots;
  if (kind.type === 'extra') return knots; // extras patch displayExtras, never the 6
  const knot = next[kind.index];
  if (kind.type === 'anchor') {
    knot.point = moved;
  } else if (kind.type === 'in') {
    knot.handleIn = moved;
  } else {
    knot.handleOut = moved;
  }
  return next;
}

// The 2 side edges run straight corner-to-corner (anchors only from the 6-knot
// array; top/bottom come from the envelope when extras exist).
const RIGHT_EDGE: number[] = [2, 3];
const LEFT_EDGE: number[] = [5, 0];

/** Outline rendering order: top (with extras via the envelope), right, bottom
 * (with extras, drawn BR→BL to keep the clockwise loop), left — then re-close
 * to the start corner. */
function buildOutlinePoints(knots: ArtworkTextWrapKnots, extras: WrapExtraKnot[]): number[] {
  const pts: number[] = [];
  const perEdge = OUTLINE_SAMPLES / 4;
  const env = buildWrapEnvelope(knots, extras);
  for (let i = 0; i < perEdge; i++) {
    const p = env.top(i / perEdge);
    pts.push(p.x, p.y);
  }
  for (let i = 0; i < perEdge; i++) {
    const p = sampleWrapEdge(knots, RIGHT_EDGE, i / perEdge);
    pts.push(p.x, p.y);
  }
  for (let i = 0; i < perEdge; i++) {
    const p = env.bottom(1 - i / perEdge);
    pts.push(p.x, p.y);
  }
  for (let i = 0; i < perEdge; i++) {
    const p = sampleWrapEdge(knots, LEFT_EDGE, i / perEdge);
    pts.push(p.x, p.y);
  }
  const first = knots[0].point;
  pts.push(first.x, first.y);
  return pts;
}

/** The chosen top/bottom edge as an ordered chain: corner (id null, with the
 * exact stored/seeded corner tangent) + middle anchor (`wrap-mid`) + edge
 * extras, sorted by x. Shared by insert + clamp. `corner:*` helper entries
 * ride along inside `extras` but never become interior knots. */
function buildWrapEdgeChain(
  knots: ArtworkTextWrapKnots,
  extras: WrapExtraKnot[],
  edge: 'top' | 'bottom',
): EdgeChainItem[] {
  const leftIdx = edge === 'top' ? 0 : 5;
  const midIdx = edge === 'top' ? 1 : 4;
  const rightIdx = edge === 'top' ? 2 : 3;
  const mid = knots[midIdx];
  const chain: EdgeChainItem[] = [
    // Corners have ZERO handles — insertKnotIntoEdge synthesizes them with
    // max(12, span/3), same as distort. This gives the de Casteljau split
    // the same handle lengths as distort's knot insertion.
    {
      id: null,
      point: { ...knots[leftIdx].point },
      handleIn: { x: 0, y: 0 },
      handleOut: { x: 0, y: 0 },
    },
    {
      id: 'wrap-mid',
      point: { ...mid.point },
      handleIn: edge === 'bottom' ? { ...mid.handleOut } : { ...mid.handleIn },
      handleOut: edge === 'bottom' ? { ...mid.handleIn } : { ...mid.handleOut },
    },
    ...extras
      .filter((k) => k.edge === edge && !k.id.startsWith('corner:'))
      .map((k) => ({
        id: k.id,
        point: { ...k.point },
        handleIn: { ...k.handleIn },
        handleOut: { ...k.handleOut },
      })),
    {
      id: null,
      point: { ...knots[rightIdx].point },
      handleIn: { x: 0, y: 0 },
      handleOut: { x: 0, y: 0 },
    },
  ];
  return chain.sort((a, b) => a.point.x - b.point.x);
}

function updateExtraNodePosition(
  nodes: {
    pointNode: Konva.Circle;
    inNode: Konva.RegularPolygon;
    outNode: Konva.RegularPolygon;
    armLine: Konva.Line;
  },
  knot: WrapExtraKnot,
): void {
  nodes.pointNode.x(knot.point.x);
  nodes.pointNode.y(knot.point.y);
  const inAbs = { x: knot.point.x + knot.handleIn.x, y: knot.point.y + knot.handleIn.y };
  const outAbs = { x: knot.point.x + knot.handleOut.x, y: knot.point.y + knot.handleOut.y };
  nodes.inNode.x(inAbs.x);
  nodes.inNode.y(inAbs.y);
  nodes.outNode.x(outAbs.x);
  nodes.outNode.y(outAbs.y);
  nodes.armLine.points([inAbs.x, inAbs.y, knot.point.x, knot.point.y, outAbs.x, outAbs.y]);
}

/** Wrap outline handles: blue guide curve + 6 anchors (4 corners + 2 middle
 * with Bezier arms). Created imperatively via `new Konva.Circle()` /
 * `new Konva.RegularPolygon()` in a `useEffect`. Drag is driven by a
 * capture-phase `pointermove` listener on `stage.content` DOM with
 * `stopImmediatePropagation`, bypassing react-konva's per-pointermove React
 * synthetic event dispatch. Only dragEnd commits to the store; click of a
 * middle anchor reveals its Bezier arms. */
export function WrapWarpHandles({
  knots,
  extras = [],
  showHandles = false,
  rotation = 0,
  flipX = false,
  flipY = false,
  layerId,
  onKnotsCommit,
  onExtrasCommit,
  onInsertCommit,
  zoom = 1,
}: WrapWarpHandlesProps): React.ReactElement {
  // Knot dims scale with zoom (clamped): grow when zooming in, floor at base.
  const zz = Math.max(zoom, 0.0001);
  const knotDims: KnotDims = useMemo(
    () => ({
      anchorRadius: scaleWarpKnotCanvas(7, zz),
      handleRadius: scaleWarpKnotCanvas(6, zz),
      strokeWidth: scaleWarpKnotCanvas(1.2, zz, 1.2, 2),
      shadowBlur: scaleWarpKnotCanvas(4, zz),
      shadowOffsetY: scaleWarpKnotCanvas(1, zz),
    }),
    [zz],
  );
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [displayKnots, setDisplayKnots] = useState<ArtworkTextWrapKnots>(knots);
  const [displayExtras, setDisplayExtras] = useState<WrapExtraKnot[]>(extras);
  const dragRef = useRef<WrapDragOrigin | null>(null);
  const previewRef = useRef<ArtworkTextWrapKnots | null>(null);
  const previewExtrasRef = useRef<WrapExtraKnot[] | null>(null);
  const liveKnotsRef = useRef<ArtworkTextWrapKnots>(knots);
  const liveExtrasRef = useRef<WrapExtraKnot[]>(extras);
  if (!wrapDragState.active) {
    liveKnotsRef.current = displayKnots;
    liveExtrasRef.current = displayExtras;
  }

  const containerGroupRef = useRef<Konva.Group | null>(null);
  const outlineLineRef = useRef<Konva.Line | null>(null);
  const handleNodeRegistry = useRef<Map<string, Konva.Shape | null>>(new Map());
  const armLineRegistry = useRef<Map<number, Konva.Line | null>>(new Map());
  const extraNodesRef = useRef<
    Map<
      string,
      {
        pointNode: Konva.Circle;
        inNode: Konva.RegularPolygon;
        outNode: Konva.RegularPolygon;
        armLine: Konva.Line;
      }
    >
  >(new Map());

  // Stable config refs.
  const rotationRef = useRef(rotation);
  rotationRef.current = rotation;
  const flipXRef = useRef(flipX);
  flipXRef.current = flipX;
  const flipYRef = useRef(flipY);
  flipYRef.current = flipY;
  const layerIdRef = useRef(layerId);
  layerIdRef.current = layerId;
  const commitRef = useRef(onKnotsCommit);
  commitRef.current = onKnotsCommit;
  const extrasCommitRef = useRef(onExtrasCommit);
  extrasCommitRef.current = onExtrasCommit;
  const insertCommitRef = useRef(onInsertCommit);
  insertCommitRef.current = onInsertCommit;
  const showHandlesRef = useRef(showHandles);
  showHandlesRef.current = showHandles;
  const activeIndexRef = useRef(activeIndex);
  activeIndexRef.current = activeIndex;
  const setActiveIndexRef = useRef(setActiveIndex);
  setActiveIndexRef.current = setActiveIndex;
  const displayKnotsRef = useRef(displayKnots);
  displayKnotsRef.current = displayKnots;
  const displayExtrasRef = useRef(displayExtras);
  displayExtrasRef.current = displayExtras;
  const knotDimsRef = useRef(knotDims);
  knotDimsRef.current = knotDims;
  const zoomRef = useRef(zoom);
  zoomRef.current = zoom;

  useEffect(() => {
    if (!wrapDragState.active) {
      setDisplayKnots(knots);
      liveKnotsRef.current = knots;
    }
  }, [knots]);

  useEffect(() => {
    if (!wrapDragState.active) {
      setDisplayExtras(extras);
      liveExtrasRef.current = extras;
    }
  }, [extras]);

  useEffect(() => {
    if (!showHandles) setActiveIndex(null);
  }, [showHandles]);

  const pushPreview = (next: ArtworkTextWrapKnots) => {
    previewRef.current = next;
    wrapDragState.previewKnots = next;
    liveKnotsRef.current = next;
    // Imperatively update the outline Line via Konva ref.
    if (outlineLineRef.current) {
      outlineLineRef.current.points(
        buildOutlinePoints(next, previewExtrasRef.current ?? liveExtrasRef.current),
      );
    }
    // Imperatively update ALL handle positions via Konva refs.
    const reg = handleNodeRegistry.current;
    for (let i = 0; i < next.length; i++) {
      const knot = next[i];
      const anchor = reg.get(`anchor-${i}`);
      if (anchor) {
        anchor.x(knot.point.x);
        anchor.y(knot.point.y);
      }
      const inNode = reg.get(`in-${i}`);
      if (inNode) {
        inNode.x(knot.point.x + knot.handleIn.x);
        inNode.y(knot.point.y + knot.handleIn.y);
      }
      const outNode = reg.get(`out-${i}`);
      if (outNode) {
        outNode.x(knot.point.x + knot.handleOut.x);
        outNode.y(knot.point.y + knot.handleOut.y);
      }
    }
    // Imperatively update Bezier arm line for active anchor.
    const ai = activeIndexRef.current;
    if (ai != null) {
      const armLine = armLineRegistry.current.get(ai);
      const knot = next[ai];
      if (armLine && knot) {
        const inAbs = { x: knot.point.x + knot.handleIn.x, y: knot.point.y + knot.handleIn.y };
        const outAbs = { x: knot.point.x + knot.handleOut.x, y: knot.point.y + knot.handleOut.y };
        armLine.points([inAbs.x, inAbs.y, knot.point.x, knot.point.y, outAbs.x, outAbs.y]);
      }
    }
    containerGroupRef.current?.getLayer()?.batchDraw();
    wrapDragState.fastPathCallback?.();
  };

  // Imperative node creation + drag wiring. Runs once on mount.
  // biome-ignore lint/correctness/useExhaustiveDependencies: intentionally run once; drag handlers read fresh props via refs
  useEffect(() => {
    const group = containerGroupRef.current;
    if (!group) return;

    // Outline line — listening when transform mode so double-click can insert a
    // main edge knot. A single click on the stroke swallows the event (no board
    // select / typing start) and just deselects the active knot.
    const outlineLine = new KonvaDefault.Line({
      closed: true,
      stroke: BASELINE_COLOR,
      strokeWidth: 1.5,
      opacity: 0.85,
      listening: true,
      hitStrokeWidth: 14,
    });
    outlineLineRef.current = outlineLine;
    group.add(outlineLine);

    const clampExtraPoint = (id: string, moved: Point): Point => {
      const edge = liveExtrasRef.current.find((k) => k.id === id)?.edge ?? 'top';
      const chain = buildWrapEdgeChain(displayKnotsRef.current, liveExtrasRef.current, edge);
      const idx = chain.findIndex((c) => c.id === id);
      if (idx < 0) return moved;
      // Only clamp X (prevent crossing neighbors). No Y clamp — the knot
      // should move as freely as the preset middle anchors.
      return clampKnotInChain(chain, idx, moved, 2);
    };

    const pushExtrasPreview = (next: WrapExtraKnot[]) => {
      previewExtrasRef.current = next;
      wrapDragState.previewExtras = next;
      // Also set previewKnots so the fast path (which checks previewKnots
      // != null) runs for extra-knot drags — text updates in real-time.
      wrapDragState.previewKnots =
        previewRef.current ?? liveKnotsRef.current ?? displayKnotsRef.current;
      liveExtrasRef.current = next;
      for (const k of next) {
        const nodes = extraNodesRef.current.get(k.id);
        if (nodes) updateExtraNodePosition(nodes, k);
      }
      if (outlineLineRef.current) {
        outlineLineRef.current.points(buildOutlinePoints(displayKnotsRef.current, next));
      }
      group.getLayer()?.batchDraw();
      wrapDragState.fastPathCallback?.();
    };

    const handleOutlineDblClick = (e: Konva.KonvaEventObject<MouseEvent>) => {
      if (!showHandlesRef.current) return;
      const base = displayKnotsRef.current;
      if (!base) return;
      const stage = (e.target as Konva.Shape).getStage() ?? group.getStage();
      if (!stage) return;
      const ptr = stage.getPointerPosition();
      if (!ptr) return;
      const groupNode = containerGroupRef.current;
      if (!groupNode) return;
      const transform = groupNode.getAbsoluteTransform().copy().invert();
      const local = transform.point(ptr);
      const extrasNow = previewExtrasRef.current ?? liveExtrasRef.current;
      const env = buildWrapEnvelope(base, extrasNow);
      const topPts: Point[] = [];
      const bottomPts: Point[] = [];
      const SAMPLES = 60;
      for (let i = 0; i <= SAMPLES; i++) {
        topPts.push(env.top(i / SAMPLES));
        bottomPts.push(env.bottom(i / SAMPLES));
      }
      const hitTop = projectOntoPolyline(local, topPts);
      const hitBottom = projectOntoPolyline(local, bottomPts);
      let chosen: 'top' | 'bottom' | null = null;
      let bestHit: { point: Point; dist: number } | null = null;
      let bestDist = Number.POSITIVE_INFINITY;
      if (hitTop && hitTop.dist < bestDist) {
        bestDist = hitTop.dist;
        chosen = 'top';
        bestHit = hitTop;
      }
      if (hitBottom && hitBottom.dist < bestDist) {
        bestDist = hitBottom.dist;
        chosen = 'bottom';
        bestHit = hitBottom;
      }
      if (!bestHit || !chosen) return;
      const zz = Math.max(zoomRef.current ?? 1, 0.0001);
      const hitW = scaleWarpKnotCanvas(14, zz);
      if (bestHit.dist > hitW) return;
      (e as unknown as { cancelBubble?: boolean }).cancelBubble = true;
      const chain = buildWrapEdgeChain(base, extrasNow, chosen);
      const inserted = insertKnotIntoEdge(chain, bestHit.point);
      if (!inserted) return;
      const newKnot = inserted.next[inserted.newIndex];
      if (!newKnot) return;
      const midIdx = chosen === 'top' ? 1 : 4;
      const patchedMid = inserted.next.find((i) => i.id === 'wrap-mid');
      const nextKnots = base.map((kk, i) => {
        if (i !== midIdx || !patchedMid) return kk;
        if (chosen === 'bottom') {
          return {
            point: patchedMid.point,
            handleIn: patchedMid.handleOut,
            handleOut: patchedMid.handleIn,
          };
        }
        return {
          point: patchedMid.point,
          handleIn: patchedMid.handleIn,
          handleOut: patchedMid.handleOut,
        };
      }) as ArtworkTextWrapKnots;
      const patched = new Map(
        inserted.next.filter((i) => i.id !== null).map((i) => [i.id as string, i] as const),
      );
      const otherExtras = extrasNow.filter((k) => k.edge !== chosen);
      const patchedExtras = extrasNow
        .filter((k) => k.edge === chosen && !k.id.startsWith('corner:'))
        .map((k) => {
          const p = patched.get(k.id);
          if (!p) return k;
          return { ...k, point: p.point, handleIn: p.handleIn, handleOut: p.handleOut };
        });
      const nextExtras: WrapExtraKnot[] = [
        ...otherExtras,
        ...patchedExtras,
        {
          id: inserted.newId,
          edge: chosen,
          point: { ...newKnot.point },
          handleIn: { ...newKnot.handleIn },
          handleOut: { ...newKnot.handleOut },
        },
      ];
      setDisplayKnots(nextKnots);
      liveKnotsRef.current = nextKnots;
      setDisplayExtras(nextExtras);
      liveExtrasRef.current = nextExtras;
      activeIndexRef.current = null;
      setActiveIndexRef.current(null);
      if (insertCommitRef.current) {
        insertCommitRef.current(nextKnots, nextExtras);
      } else {
        if (commitRef.current) commitRef.current(nextKnots);
        if (extrasCommitRef.current) extrasCommitRef.current(nextExtras);
      }
      if (outlineLineRef.current) {
        outlineLineRef.current.points(buildOutlinePoints(nextKnots, nextExtras));
      }
      group.getLayer()?.batchDraw();
      wrapDragState.fastPathCallback?.();
    };
    outlineLine.on('click tap', (e) => {
      if (!showHandlesRef.current) return;
      if (!displayKnotsRef.current) return;
      (e as unknown as { cancelBubble?: boolean }).cancelBubble = true;
      activeIndexRef.current = null;
      setActiveIndexRef.current(null);
    });
    outlineLine.on('dblclick dbltap', handleOutlineDblClick);

    const dims = () => knotDimsRef.current;
    const commonShapeProps = () =>
      ({
        fill: HANDLE_FILL,
        stroke: BASELINE_COLOR,
        strokeWidth: dims().strokeWidth,
        ...WARP_HANDLE_SHADOW,
        shadowBlur: dims().shadowBlur,
        shadowOffsetY: dims().shadowOffsetY,
      }) as const;

    const captureOpts: AddEventListenerOptions = { capture: true };

    const setDragListening = (listening: boolean) => {
      for (const [, hn] of handleNodeRegistry.current) if (hn) hn.listening(listening);
      for (const [, ex] of extraNodesRef.current) {
        ex.pointNode.listening(listening);
        ex.inNode.listening(listening);
        ex.outNode.listening(listening);
      }
      outlineLine.listening(listening);
    };

    const onCapturePointerMove = (e: PointerEvent) => {
      const origin = dragRef.current;
      if (!origin) return;
      const stage = group.getStage();
      if (!stage) return;
      stage.setPointersPositions(e);
      const ptr = stage.getPointerPosition();
      if (!ptr) return;
      e.stopImmediatePropagation();
      // stage.getPointerPosition() is viewport-local (canvas × zoom). Divide by
      // Stage scale so delta matches canvas units — same as ArtworkTextSelectionChrome.
      const stageScale = stage.scaleX() || zoomRef.current || 1;
      const safeScale = Math.max(stageScale, 0.0001);
      const screenDx = (ptr.x - origin.pointerAbs.x) / safeScale;
      const screenDy = (ptr.y - origin.pointerAbs.y) / safeScale;
      const unrotated = rotatePoint(
        { x: screenDx, y: screenDy },
        { x: 0, y: 0 },
        -rotationRef.current * (Math.PI / 180),
      );
      const dx = unrotated.x * (flipXRef.current ? -1 : 1);
      const dy = unrotated.y * (flipYRef.current ? -1 : 1);
      const moved = { x: origin.originalVector.x + dx, y: origin.originalVector.y + dy };
      if (origin.kind.type === 'extra') {
        const currentExtras =
          previewExtrasRef.current ?? liveExtrasRef.current ?? displayExtrasRef.current;
        pushExtrasPreview(updateWrapExtras(currentExtras, origin.kind, moved, clampExtraPoint));
        return;
      }
      const base = displayKnotsRef.current;
      const current = previewRef.current ?? liveKnotsRef.current ?? base;
      pushPreview(updateWrapKnots(current, origin.kind, moved));
    };

    const onWindowPointerUp = () => {
      const stage = group.getStage();
      const content = (stage as unknown as { content?: HTMLElement } | null)?.content;
      if (content) {
        content.removeEventListener('pointermove', onCapturePointerMove, captureOpts);
      }
      const origin = dragRef.current;
      if (!origin) return;
      if (origin.kind.type === 'extra') {
        if (previewExtrasRef.current) {
          setDisplayExtras(previewExtrasRef.current);
          liveExtrasRef.current = previewExtrasRef.current;
        }
        wrapDragState.active = false;
        wrapDragState.activeLayerId = null;
        wrapDragState.justDragged = true;
        wrapDragState.onDragEnd?.();
        if (previewExtrasRef.current && extrasCommitRef.current) {
          extrasCommitRef.current(previewExtrasRef.current);
        }
        previewExtrasRef.current = null;
        wrapDragState.previewExtras = null;
        wrapDragState.previewBounds = null;
        dragRef.current = null;
        const dragStage = group.getStage();
        resetStageCursor(dragStage);
        setDragListening(true);
        group.getLayer()?.batchDraw();
        return;
      }
      if (previewRef.current) {
        setDisplayKnots(previewRef.current);
        liveKnotsRef.current = previewRef.current;
      }
      wrapDragState.active = false;
      wrapDragState.activeLayerId = null;
      wrapDragState.justDragged = true;
      wrapDragState.onDragEnd?.();
      if (previewRef.current && commitRef.current) commitRef.current(previewRef.current);
      previewRef.current = null;
      wrapDragState.previewKnots = null;
      wrapDragState.previewBounds = null;
      wrapDragState.liveGeometry = null;
      dragRef.current = null;
      const dragStage = group.getStage();
      resetStageCursor(dragStage);
      setDragListening(true);
      group.getLayer()?.batchDraw();
    };

    // Create handle nodes for all knots (6 for wrap).
    const maxKnots = displayKnotsRef.current.length;
    for (let index = 0; index < maxKnots; index++) {
      const isCorner = isWrapCornerIndex(index);

      // Arm line for this anchor (listening=false) — only middle anchors show arms.
      const armLine = new KonvaDefault.Line({
        stroke: BASELINE_COLOR,
        strokeWidth: 1,
        opacity: 0.55,
        listening: false,
      });
      armLineRegistry.current.set(index, armLine);
      group.add(armLine);

      // Anchor circle — corners use anchorRadius, middle use handleRadius.
      const anchorNode = new KonvaDefault.Circle({
        radius: isCorner ? dims().anchorRadius : dims().handleRadius,
        x: 0,
        y: 0,
        ...commonShapeProps(),
      });
      const anchorKind: WrapNodeKind = { type: 'anchor', index };
      anchorNode.on('click tap', () => {
        setActiveIndexRef.current(index);
      });
      anchorNode.on('mouseenter', () => {
        if (wrapDragState.active) return;
        const stage = anchorNode.getStage();
        if (stage?.container()) stage.container().style.cursor = 'move';
      });
      anchorNode.on('mouseleave', () => {
        if (wrapDragState.active) return;
        const stage = anchorNode.getStage();
        resetStageCursor(stage);
      });
      anchorNode.on('pointerdown', (e) => {
        e.cancelBubble = true;
        if (!isCorner) setActiveIndexRef.current(index);
        const vector = getWrapVector(liveKnotsRef.current, liveExtrasRef.current, anchorKind);
        const stage = anchorNode.getStage();
        if (!stage) return;
        const ptr = stage.getPointerPosition();
        if (!ptr) return;
        if (stage.container()) stage.container().style.cursor = 'move';
        wrapDragState.active = true;
        wrapDragState.activeLayerId = layerIdRef.current ?? null;
        wrapDragState.justDragged = false;
        dragRef.current = {
          kind: anchorKind,
          pointerAbs: { x: ptr.x, y: ptr.y },
          originalVector: { ...vector },
        };
        setDragListening(false);
        const content = (stage as unknown as { content?: HTMLElement }).content;
        if (content) {
          content.addEventListener('pointermove', onCapturePointerMove, captureOpts);
        }
        window.addEventListener('pointerup', onWindowPointerUp, { once: true });
      });
      handleNodeRegistry.current.set(`anchor-${index}`, anchorNode);
      group.add(anchorNode);

      // Bezier arm handles (diamonds) — in + out — only for middle anchors.
      if (!isCorner) {
        for (const armType of ['in', 'out'] as const) {
          const armNode = new KonvaDefault.RegularPolygon({
            sides: 4,
            radius: dims().handleRadius,
            x: 0,
            y: 0,
            ...commonShapeProps(),
          });
          const armKind: WrapNodeKind = { type: armType, index };
          armNode.on('mouseenter', () => {
            if (wrapDragState.active) return;
            const stage = armNode.getStage();
            if (stage?.container()) stage.container().style.cursor = 'move';
          });
          armNode.on('mouseleave', () => {
            if (wrapDragState.active) return;
            const stage = armNode.getStage();
            resetStageCursor(stage);
          });
          armNode.on('pointerdown', (e) => {
            e.cancelBubble = true;
            setActiveIndexRef.current(index);
            const vector = getWrapVector(liveKnotsRef.current, liveExtrasRef.current, armKind);
            const stage = armNode.getStage();
            if (!stage) return;
            const ptr = stage.getPointerPosition();
            if (!ptr) return;
            if (stage.container()) stage.container().style.cursor = 'move';
            wrapDragState.active = true;
            wrapDragState.activeLayerId = layerIdRef.current ?? null;
            wrapDragState.justDragged = false;
            dragRef.current = {
              kind: armKind,
              pointerAbs: { x: ptr.x, y: ptr.y },
              originalVector: { ...vector },
            };
            setDragListening(false);
            const content = (stage as unknown as { content?: HTMLElement }).content;
            if (content) {
              content.addEventListener('pointermove', onCapturePointerMove, captureOpts);
            }
            window.addEventListener('pointerup', onWindowPointerUp, { once: true });
          });
          handleNodeRegistry.current.set(`${armType}-${index}`, armNode);
          group.add(armNode);
        }
      }
    }

    // Extra edge-knot nodes are created/destroyed on demand (one per double-click
    // insert). Point = anchor circle; in/out = bezier arm diamonds; mirrored drag
    // semantics of the base knots, but each extra owns its arms independently.
    const ensureExtraNodes = () => {
      const currentExtras = displayExtrasRef.current;
      for (const knot of currentExtras) {
        if (knot.id.startsWith('corner:')) continue; // helper entries, not draggable knots
        if (extraNodesRef.current.has(knot.id)) continue;
        const pointNode = new KonvaDefault.Circle({
          radius: dims().anchorRadius,
          fill: HANDLE_FILL,
          stroke: BASELINE_COLOR,
          strokeWidth: dims().strokeWidth,
          ...WARP_HANDLE_SHADOW,
          shadowBlur: dims().shadowBlur,
          shadowOffsetY: dims().shadowOffsetY,
          x: knot.point.x,
          y: knot.point.y,
        });
        const inNode = new KonvaDefault.RegularPolygon({
          sides: 4,
          radius: dims().handleRadius,
          fill: HANDLE_FILL,
          stroke: BASELINE_COLOR,
          strokeWidth: dims().strokeWidth,
          ...WARP_HANDLE_SHADOW,
          shadowBlur: dims().shadowBlur,
          shadowOffsetY: dims().shadowOffsetY,
          x: knot.point.x + knot.handleIn.x,
          y: knot.point.y + knot.handleIn.y,
        });
        const outNode = new KonvaDefault.RegularPolygon({
          sides: 4,
          radius: dims().handleRadius,
          fill: HANDLE_FILL,
          stroke: BASELINE_COLOR,
          strokeWidth: dims().strokeWidth,
          ...WARP_HANDLE_SHADOW,
          shadowBlur: dims().shadowBlur,
          shadowOffsetY: dims().shadowOffsetY,
          x: knot.point.x + knot.handleOut.x,
          y: knot.point.y + knot.handleOut.y,
        });
        const armLine = new KonvaDefault.Line({
          stroke: BASELINE_COLOR,
          strokeWidth: 1,
          opacity: 0.55,
          listening: false,
          points: [
            knot.point.x + knot.handleIn.x,
            knot.point.y + knot.handleIn.y,
            knot.point.x,
            knot.point.y,
            knot.point.x + knot.handleOut.x,
            knot.point.y + knot.handleOut.y,
          ],
        });
        const makeExtraKind = (part: 'point' | 'in' | 'out'): WrapNodeKind => ({
          type: 'extra',
          id: knot.id,
          part,
        });
        const attachExtraDrag = (node: Konva.Shape, part: 'point' | 'in' | 'out') => {
          node.on('pointerdown', (e) => {
            (e as unknown as { cancelBubble?: boolean }).cancelBubble = true;
            const vector = getWrapVector(
              displayKnotsRef.current,
              liveExtrasRef.current,
              makeExtraKind(part),
            );
            const stage = node.getStage();
            if (!stage) return;
            const ptr = stage.getPointerPosition();
            if (!ptr) return;
            if (stage.container()) stage.container().style.cursor = 'move';
            wrapDragState.active = true;
            wrapDragState.activeLayerId = layerIdRef.current ?? null;
            wrapDragState.justDragged = false;
            dragRef.current = {
              kind: makeExtraKind(part),
              pointerAbs: { x: ptr.x, y: ptr.y },
              originalVector: { ...vector },
            };
            setDragListening(false);
            const content = (stage as unknown as { content?: HTMLElement }).content;
            if (content) {
              content.addEventListener('pointermove', onCapturePointerMove, captureOpts);
            }
            window.addEventListener('pointerup', onWindowPointerUp, { once: true });
          });
          node.on('click tap', (e) => {
            (e as unknown as { cancelBubble?: boolean }).cancelBubble = true;
          });
          node.on('mouseenter', () => {
            if (wrapDragState.active) return;
            const stage = node.getStage();
            if (stage?.container()) stage.container().style.cursor = 'move';
          });
          node.on('mouseleave', () => {
            if (wrapDragState.active) return;
            const stage = node.getStage();
            resetStageCursor(stage);
          });
        };
        attachExtraDrag(pointNode, 'point');
        attachExtraDrag(inNode, 'in');
        attachExtraDrag(outNode, 'out');
        // Double-click on an inserted knot removes it (delete gesture).
        pointNode.on('dblclick dbltap', (e) => {
          (e as unknown as { cancelBubble?: boolean }).cancelBubble = true;
          if (!showHandlesRef.current) return;
          const current = displayExtrasRef.current;
          const next = current.filter((k) => k.id !== knot.id);
          if (next.length === current.length) return;
          setDisplayExtras(next);
          liveExtrasRef.current = next;
          previewExtrasRef.current = null;
          activeIndexRef.current = null;
          setActiveIndexRef.current(null);
          if (extrasCommitRef.current) extrasCommitRef.current(next);
          if (outlineLineRef.current) {
            outlineLineRef.current.points(buildOutlinePoints(displayKnotsRef.current, next));
          }
          group.getLayer()?.batchDraw();
          wrapDragState.fastPathCallback?.();
        });
        extraNodesRef.current.set(knot.id, { pointNode, inNode, outNode, armLine });
        group.add(armLine);
        group.add(pointNode);
        group.add(inNode);
        group.add(outNode);
      }
      // Remove nodes whose knot no longer exists.
      for (const [id, nodes] of Array.from(extraNodesRef.current.entries())) {
        if (!currentExtras.find((k) => k.id === id)) {
          nodes.pointNode.destroy();
          nodes.inNode.destroy();
          nodes.outNode.destroy();
          nodes.armLine.destroy();
          extraNodesRef.current.delete(id);
        }
      }
    };

    // Sync imperative node positions + visibility.
    const syncImperative = () => {
      const base = displayKnotsRef.current;
      if (!base) return;
      ensureExtraNodes();
      const reg = handleNodeRegistry.current;
      const ai = activeIndexRef.current;
      // Outline points.
      if (outlineLineRef.current) {
        outlineLineRef.current.points(buildOutlinePoints(base, displayExtrasRef.current));
        outlineLineRef.current.visible(showHandlesRef.current);
        outlineLineRef.current.listening(showHandlesRef.current);
        const zz = Math.max(zoomRef.current ?? 1, 0.0001);
        outlineLineRef.current.hitStrokeWidth(scaleWarpKnotCanvas(14, zz));
      }
      for (let index = 0; index < base.length; index++) {
        const knot = base[index];
        const isCorner = isWrapCornerIndex(index);
        const anchor = reg.get(`anchor-${index}`);
        if (anchor) {
          anchor.x(knot.point.x);
          anchor.y(knot.point.y);
          if (anchor instanceof KonvaDefault.Circle)
            anchor.radius(isCorner ? dims().anchorRadius : dims().handleRadius);
          anchor.strokeWidth(dims().strokeWidth);
          anchor.shadowBlur(dims().shadowBlur);
          anchor.shadowOffsetY(dims().shadowOffsetY);
          anchor.visible(showHandlesRef.current);
        }
        // Arm line + Bezier handles only for middle anchors.
        if (!isCorner) {
          const armLine = armLineRegistry.current.get(index);
          if (armLine) {
            const inAbs = { x: knot.point.x + knot.handleIn.x, y: knot.point.y + knot.handleIn.y };
            const outAbs = {
              x: knot.point.x + knot.handleOut.x,
              y: knot.point.y + knot.handleOut.y,
            };
            armLine.points([inAbs.x, inAbs.y, knot.point.x, knot.point.y, outAbs.x, outAbs.y]);
            armLine.visible(showHandlesRef.current && ai === index);
          }
          const inNode = reg.get(`in-${index}`);
          if (inNode) {
            inNode.x(knot.point.x + knot.handleIn.x);
            inNode.y(knot.point.y + knot.handleIn.y);
            inNode.visible(showHandlesRef.current && ai === index);
            if (inNode instanceof KonvaDefault.RegularPolygon) inNode.radius(dims().handleRadius);
            inNode.strokeWidth(dims().strokeWidth);
            inNode.shadowBlur(dims().shadowBlur);
            inNode.shadowOffsetY(dims().shadowOffsetY);
          }
          const outNode = reg.get(`out-${index}`);
          if (outNode) {
            outNode.x(knot.point.x + knot.handleOut.x);
            outNode.y(knot.point.y + knot.handleOut.y);
            outNode.visible(showHandlesRef.current && ai === index);
            if (outNode instanceof KonvaDefault.RegularPolygon) outNode.radius(dims().handleRadius);
            outNode.strokeWidth(dims().strokeWidth);
            outNode.shadowBlur(dims().shadowBlur);
            outNode.shadowOffsetY(dims().shadowOffsetY);
          }
        }
      }
      const visibleExtras = showHandlesRef.current;
      for (const [id, nodes] of extraNodesRef.current) {
        const knot = displayExtrasRef.current.find((k) => k.id === id);
        if (!knot) continue;
        updateExtraNodePosition(nodes, knot);
        // Extra knots keep their Bezier arms visible while handles are shown
        // (they have no per-knot active state like the 6 base anchors).
        nodes.armLine.visible(visibleExtras);
        nodes.inNode.visible(visibleExtras);
        nodes.outNode.visible(visibleExtras);
        nodes.pointNode.visible(visibleExtras);
        nodes.pointNode.radius(dims().anchorRadius);
        nodes.inNode.radius(dims().handleRadius);
        nodes.outNode.radius(dims().handleRadius);
        nodes.pointNode.strokeWidth(dims().strokeWidth);
        nodes.inNode.strokeWidth(dims().strokeWidth);
        nodes.outNode.strokeWidth(dims().strokeWidth);
        nodes.pointNode.shadowBlur(dims().shadowBlur);
        nodes.inNode.shadowBlur(dims().shadowBlur);
        nodes.outNode.shadowBlur(dims().shadowBlur);
        nodes.pointNode.shadowOffsetY(dims().shadowOffsetY);
        nodes.inNode.shadowOffsetY(dims().shadowOffsetY);
        nodes.outNode.shadowOffsetY(dims().shadowOffsetY);
      }
      group.getLayer()?.batchDraw();
    };

    syncImperative();
    (group as unknown as { _wrapSync?: () => void })._wrapSync = syncImperative;

    return () => {
      window.removeEventListener('pointerup', onWindowPointerUp);
      const stage = group.getStage();
      const content = (stage as unknown as { content?: HTMLElement } | null)?.content;
      if (content) {
        content.removeEventListener('pointermove', onCapturePointerMove, captureOpts);
      }
      for (const [, n] of handleNodeRegistry.current) n?.destroy();
      handleNodeRegistry.current.clear();
      for (const [, l] of armLineRegistry.current) l?.destroy();
      armLineRegistry.current.clear();
      for (const [, ex] of extraNodesRef.current) {
        ex.pointNode.destroy();
        ex.inNode.destroy();
        ex.outNode.destroy();
        ex.armLine.destroy();
      }
      extraNodesRef.current.clear();
      outlineLine.destroy();
      outlineLineRef.current = null;
      (group as unknown as { _wrapSync?: () => void })._wrapSync = undefined;
    };
  }, []);

  // Re-sync imperative nodes when props change.
  // biome-ignore lint/correctness/useExhaustiveDependencies: deps are intentional re-sync triggers
  useEffect(() => {
    const group = containerGroupRef.current;
    const sync = (group as unknown as { _wrapSync?: () => void })?._wrapSync;
    sync?.();
  }, [displayKnots, displayExtras, activeIndex, knotDims, showHandles]);

  return (
    <Group>
      <Group
        ref={(node) => {
          containerGroupRef.current = node;
        }}
      >
        {/* Outline + arm lines + handle nodes are created imperatively in the
         * mount effect above and added to this group. */}
      </Group>
    </Group>
  );
}

interface KnotDims {
  anchorRadius: number;
  handleRadius: number;
  strokeWidth: number;
  shadowBlur: number;
  shadowOffsetY: number;
}
