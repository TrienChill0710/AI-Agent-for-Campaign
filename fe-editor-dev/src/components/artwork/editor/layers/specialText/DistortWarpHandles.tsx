'use client';

import type Konva from 'konva';
import KonvaDefault from 'konva';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Group } from 'react-konva';

import {
  resetStageCursor,
  scaleWarpKnotCanvas,
} from '@/components/artwork/editor/chrome/canvasUtils';
import { rotatePoint, type Point } from '@makeit-pod/core/shared/geometry/point';
import {
  buildDistortEnvelope,
  getDistortPointsWidth,
} from '@makeit-pod/core/artwork/layers/text/warp/engine/distort/distortEnvelope';
import type {
  DistortExtraKnot,
  DistortMidKnot,
  DistortPoints,
} from '@makeit-pod/core/artwork/layers/text/warp/engine/distort/distortTypes';
import { distortDragState } from '@/lib/artwork/warpText/distort/distortDragState';
import { WARP_HANDLE_SHADOW } from '@/lib/artwork/warpText/warpHandleShadow';
import {
  clampKnotInChain,
  flatToPoints,
  insertKnotIntoEdge,
  projectOntoPolyline,
  type EdgeChainItem,
} from '@makeit-pod/core/artwork/layers/text/warp/engine/knotEditMath';

const BASELINE_COLOR = '#1188FF';
const HANDLE_FILL = '#FFFFFF';

export type DistortNodeKind =
  | 'topLeft'
  | 'topMid'
  | 'topMidIn'
  | 'topMidOut'
  | 'topRight'
  | 'bottomLeft'
  | 'bottomMid'
  | 'bottomMidIn'
  | 'bottomMidOut'
  | 'bottomRight'
  | `extra:${string}`
  | `extra:${string}:in`
  | `extra:${string}:out`;

interface DistortDragOrigin {
  kind: DistortNodeKind;
  pointerAbs: Point;
  originalVector: Point;
}

function updateExtraNodePosition(
  nodes: {
    pointNode: Konva.Circle;
    inNode: Konva.RegularPolygon;
    outNode: Konva.RegularPolygon;
    armLine: Konva.Line;
  },
  knot: DistortExtraKnot,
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

/** The chosen edge as an ordered chain: corner (id null) + mid + extras, sorted
 * by x, where the corners bookend the chain. Used by insert/clamp math. */
function buildEdgeChainForInsert(base: DistortPoints, chosen: 'top' | 'bottom'): EdgeChainItem[] {
  const midId = chosen === 'top' ? 'topMid' : 'bottomMid';
  const mid = chosen === 'top' ? base.topMid : base.bottomMid;
  const left = chosen === 'top' ? base.topLeft : base.bottomLeft;
  const right = chosen === 'top' ? base.topRight : base.bottomRight;
  const chain: EdgeChainItem[] = [
    { id: null, point: { ...left }, handleIn: { x: 0, y: 0 }, handleOut: { x: 0, y: 0 } },
    {
      id: midId,
      point: { ...mid.point },
      handleIn: { ...mid.handleIn },
      handleOut: { ...mid.handleOut },
    },
    ...(base.extraKnots ?? [])
      .filter((k) => k.edge === chosen)
      .map((k) => ({
        id: k.id,
        point: { ...k.point },
        handleIn: { ...k.handleIn },
        handleOut: { ...k.handleOut },
      })),
    { id: null, point: { ...right }, handleIn: { x: 0, y: 0 }, handleOut: { x: 0, y: 0 } },
  ];
  return chain.sort((a, b) => a.point.x - b.point.x);
}

function buildInsertedDistortKnot(
  base: DistortPoints,
  chosen: 'top' | 'bottom',
  hitPoint: Point,
): { next: DistortPoints; newId: string } | null {
  const inserted = insertKnotIntoEdge(buildEdgeChainForInsert(base, chosen), hitPoint);
  if (!inserted) return null;
  const { next, newIndex, newId } = inserted;
  const newKnot = next[newIndex];
  if (!newKnot) return null;
  const midId = chosen === 'top' ? 'topMid' : 'bottomMid';
  const patched = new Map(
    next.filter((i) => i.id !== null).map((i) => [i.id as string, i] as const),
  );
  const patchedMid = patched.get(midId);
  const nextTopMid =
    chosen === 'top' && patchedMid
      ? { point: patchedMid.point, handleIn: patchedMid.handleIn, handleOut: patchedMid.handleOut }
      : base.topMid;
  const nextBottomMid =
    chosen === 'bottom' && patchedMid
      ? { point: patchedMid.point, handleIn: patchedMid.handleIn, handleOut: patchedMid.handleOut }
      : base.bottomMid;
  const nextExtras = (base.extraKnots ?? []).map((k) => {
    const p = patched.get(k.id);
    if (!p) return k;
    return { ...k, point: p.point, handleIn: p.handleIn, handleOut: p.handleOut };
  });
  nextExtras.push({
    id: newId,
    edge: chosen,
    point: { ...newKnot.point },
    handleIn: { ...newKnot.handleIn },
    handleOut: { ...newKnot.handleOut },
  });
  return {
    next: { ...base, topMid: nextTopMid, bottomMid: nextBottomMid, extraKnots: nextExtras },
    newId,
  };
}

interface DistortWarpHandlesProps {
  /** Content-space render offset of the distort canvas (matches DistortWarpCanvas). */
  offsetX: number;
  offsetY: number;
  distortPoints?: DistortPoints;
  /** Rotation of the parent text layer in degrees — used to un-rotate drag deltas. */
  rotation?: number;
  /** Parent layer flip — used to un-flip drag deltas so mesh points stay in content space. */
  flipX?: boolean;
  flipY?: boolean;
  layerId?: string;
  onDistortPointsCommit?: (next: DistortPoints) => void;
  showHandles?: boolean;
  /** Canvas zoom factor. Knot dims divide via `scaleWarpKnotCanvas` to scale with zoom (clamped). */
  zoom?: number;
}

/** Distort warp handle nodes (outline + knots + Bezier arms), created
 * imperatively via `new Konva.Circle()` / `new Konva.RegularPolygon()` in a
 * `useEffect` and added directly to the container group (a Konva.Group rendered
 * by react-konva so it inherits the overlay's transform chain).
 *
 * Drag is driven by native `window` pointer events (pointermove / pointerup),
 * NOT by Konva `draggable` + `onDragMove`. This bypasses react-konva's
 * per-pointermove React synthetic event dispatch (`processDispatchQueue` +
 * `batchedUpdates$1` = ~43% CPU/frame) — the measured bottleneck. React does
 * not re-render during drag MOVE; only dragEnd commits to the store (React
 * re-render) and on click of a mid anchor to reveal its Bezier arms.
 *
 * `pushDistortPreview` updates handle node positions imperatively via
 * `node.x()/node.y()` + `batchDraw`, and drives the render node's fast path via
 * `distortDragState.fastPathCallback`. */
export function DistortWarpHandles({
  offsetX,
  offsetY,
  distortPoints,
  rotation = 0,
  flipX = false,
  flipY = false,
  layerId,
  onDistortPointsCommit,
  showHandles = false,
  zoom = 1,
}: DistortWarpHandlesProps) {
  const [displayPoints, setDisplayPoints] = useState<DistortPoints | undefined>(distortPoints);
  const [activeIndex, setActiveIndex] = useState<string | null>(null);
  const z = Math.max(zoom, 0.0001);
  const knotDims: KnotDims = useMemo(
    () => ({
      anchorRadius: 6 / z,
      handleRadius: 6 / z,
      strokeWidth: 1.4 / z,
      shadowBlur: 0,
      shadowOffsetY: 0,
    }),
    [z],
  );

  const distortDragRef = useRef<DistortDragOrigin | null>(null);
  const distortPreviewRef = useRef<DistortPoints | null>(null);
  const livePointsRef = useRef<DistortPoints | undefined>(displayPoints);
  if (!distortDragState.active) livePointsRef.current = displayPoints;

  // Container group ref — imperative handle nodes are added to this Konva.Group
  // so they inherit the overlay's transform chain (position/rotation/flip).
  const containerGroupRef = useRef<Konva.Group | null>(null);
  // Imperative node registries — pushDistortPreview updates positions directly
  // via node.x()/node.y() during drag, bypassing React reconcile.
  const outlineLineRef = useRef<Konva.Line | null>(null);
  const handleNodeRegistry = useRef<Map<DistortNodeKind, Konva.Shape | null>>(new Map());
  const armLineRegistry = useRef<Map<string, Konva.Line | null>>(new Map());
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
  const zoomRef = useRef(zoom);
  zoomRef.current = zoom;
  // Stable config refs so the imperative effect reads fresh props without
  // re-subscribing. The effect runs once (mount/unmount); drag handlers read
  // these refs for current rotation/flip/layerId/commit/showHandles/activeIndex.
  const rotationRef = useRef(rotation);
  rotationRef.current = rotation;
  const flipXRef = useRef(flipX);
  flipXRef.current = flipX;
  const flipYRef = useRef(flipY);
  flipYRef.current = flipY;
  const layerIdRef = useRef(layerId);
  layerIdRef.current = layerId;
  const commitRef = useRef(onDistortPointsCommit);
  commitRef.current = onDistortPointsCommit;
  const showHandlesRef = useRef(showHandles);
  showHandlesRef.current = showHandles;
  const activeIndexRef = useRef(activeIndex);
  activeIndexRef.current = activeIndex;
  const setActiveIndexRef = useRef(setActiveIndex);
  setActiveIndexRef.current = setActiveIndex;
  const displayPointsRef = useRef(displayPoints);
  displayPointsRef.current = displayPoints;
  const knotDimsRef = useRef(knotDims);
  knotDimsRef.current = knotDims;

  useEffect(() => {
    if (!distortDragState.active) {
      setDisplayPoints(distortPoints);
      livePointsRef.current = distortPoints;
    }
  }, [distortPoints]);

  useEffect(() => {
    if (!showHandles) setActiveIndex(null);
  }, [showHandles]);

  const pushDistortPreview = (next: DistortPoints) => {
    distortPreviewRef.current = next;
    distortDragState.previewPoints = next;
    livePointsRef.current = next;

    if (outlineLineRef.current) {
      const outline = buildDistortOutline(next);
      outlineLineRef.current.points(buildDistortOutlinePoints(outline));
    }

    const reg = handleNodeRegistry.current;
    updateHandleNode(reg, 'topLeft', next.topLeft.x, next.topLeft.y);
    updateHandleNode(reg, 'topRight', next.topRight.x, next.topRight.y);
    updateHandleNode(reg, 'bottomLeft', next.bottomLeft.x, next.bottomLeft.y);
    updateHandleNode(reg, 'bottomRight', next.bottomRight.x, next.bottomRight.y);
    updateHandleNode(reg, 'topMid', next.topMid.point.x, next.topMid.point.y);
    updateHandleNode(
      reg,
      'topMidIn',
      next.topMid.point.x + next.topMid.handleIn.x,
      next.topMid.point.y + next.topMid.handleIn.y,
    );
    updateHandleNode(
      reg,
      'topMidOut',
      next.topMid.point.x + next.topMid.handleOut.x,
      next.topMid.point.y + next.topMid.handleOut.y,
    );
    updateHandleNode(reg, 'bottomMid', next.bottomMid.point.x, next.bottomMid.point.y);
    updateHandleNode(
      reg,
      'bottomMidIn',
      next.bottomMid.point.x + next.bottomMid.handleIn.x,
      next.bottomMid.point.y + next.bottomMid.handleIn.y,
    );
    updateHandleNode(
      reg,
      'bottomMidOut',
      next.bottomMid.point.x + next.bottomMid.handleOut.x,
      next.bottomMid.point.y + next.bottomMid.handleOut.y,
    );

    updateArmLine(armLineRegistry.current, 'topMid', next.topMid);
    updateArmLine(armLineRegistry.current, 'bottomMid', next.bottomMid);

    for (const k of next.extraKnots ?? []) {
      const nodes = extraNodesRef.current.get(k.id);
      if (nodes) updateExtraNodePosition(nodes, k);
    }

    containerGroupRef.current?.getLayer()?.batchDraw();
    distortDragState.fastPathCallback?.();
  };

  // Imperative node creation + drag wiring. Runs once on mount (when the
  // container group is available) and tears down on unmount. This bypasses
  // react-konva's event dispatch entirely during drag.
  // biome-ignore lint/correctness/useExhaustiveDependencies: intentionally run once; drag handlers read fresh props via refs
  useEffect(() => {
    const group = containerGroupRef.current;
    if (!group) return;

    // Outline line — listening when transform mode so double-click can insert a main knot.
    // It lives in the `artwork-warp-handles` layer ABOVE the board layer, so a
    // double-click on the stroke is captured here and never bubbles to the text
    // node's onDblClick (typing mode). A single click on the stroke just
    // deselects the active knot and is also swallowed so it doesn't select the
    // board or start typing — only a dblclick directly on the text interior
    // (outside the hitStrokeWidth) falls through to the board layer and opens
    // the editor.
    const outlineLine = new KonvaDefault.Line({
      closed: true,
      stroke: BASELINE_COLOR,
      strokeWidth: 1.5,
      listening: true,
      hitStrokeWidth: 14,
    });
    outlineLineRef.current = outlineLine;
    group.add(outlineLine);
    // Single click on the outline stroke: swallow the event so it doesn't hit
    // the board's transparent Rect and doesn't start typing; just deselect the
    // active knot (hide its arms) like the Wrap outline does.
    outlineLine.on('click tap', (e: Konva.KonvaEventObject<MouseEvent>) => {
      if (!showHandlesRef.current) return;
      const base = displayPointsRef.current;
      if (!base || base.mode !== 'transform') return;
      (e as unknown as { cancelBubble?: boolean }).cancelBubble = true;
      activeIndexRef.current = null;
      setActiveIndex(null);
    });
    const handleOutlineDblClick = (e: Konva.KonvaEventObject<MouseEvent>) => {
      if (!showHandlesRef.current) return;
      const base = displayPointsRef.current;
      if (!base || base.mode !== 'transform') return;
      const stage = (e.target as Konva.Shape).getStage() ?? group.getStage();
      if (!stage) return;
      const ptr = stage.getPointerPosition();
      if (!ptr) return;
      const groupNode = containerGroupRef.current;
      if (!groupNode) return;
      const transform = groupNode.getAbsoluteTransform().copy().invert();
      const local = transform.point(ptr);
      const outline = buildDistortOutline(base);
      const topPts = flatToPoints(outline.top);
      const bottomPts = flatToPoints(outline.bottom);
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
      if (bestDist > hitW) return;
      (e as unknown as { cancelBubble?: boolean }).cancelBubble = true;
      // Subdivision: a fresh knot must not deform the existing edge.
      // We split the original segment [left,right] that contains the click point.
      // To keep the two new cubics exactly on the old cubic, the neighboring
      // handles must also be shortened to 1/3 of their new sub-spans. Otherwise
      // the old handles (e.g. 24) stick out beyond the short sub-span and the
      // line kinks (the "line cũ bị cong" report).
      const inserted = buildInsertedDistortKnot(base, chosen, bestHit.point);
      if (!inserted) return;
      const { next, newId: id } = inserted;
      setDisplayPoints(next);
      livePointsRef.current = next;
      activeIndexRef.current = `extra:${id}`;
      setActiveIndex(`extra:${id}`);
      if (commitRef.current) commitRef.current(next);
      // Nodes will be created by syncImperative on next render; force immediate sync if possible.
      // Push preview outline immediately for visual feedback.
      if (outlineLineRef.current) {
        const o = buildDistortOutline(next);
        outlineLineRef.current.points(buildDistortOutlinePoints(o));
      }
      group.getLayer()?.batchDraw();
      distortDragState.fastPathCallback?.();
    };
    outlineLine.on('dblclick dbltap', handleOutlineDblClick);

    // Arm lines (listening=false — never triggers drag).
    const topArmLine = new KonvaDefault.Line({
      stroke: BASELINE_COLOR,
      strokeWidth: 1,
      listening: false,
    });
    const bottomArmLine = new KonvaDefault.Line({
      stroke: BASELINE_COLOR,
      strokeWidth: 1,
      listening: false,
    });
    armLineRegistry.current.set('topMid', topArmLine);
    armLineRegistry.current.set('bottomMid', bottomArmLine);
    group.add(topArmLine);
    group.add(bottomArmLine);

    // Helper to create a handle shape with common visual + event wiring.
    const dims = () => knotDimsRef.current;
    const commonShapeProps = (point: Point) =>
      ({
        x: point.x,
        y: point.y,
        fill: HANDLE_FILL,
        stroke: BASELINE_COLOR,
        strokeWidth: dims().strokeWidth,
        ...WARP_HANDLE_SHADOW,
        shadowBlur: dims().shadowBlur,
        shadowOffsetY: dims().shadowOffsetY,
      }) as const;

    // Create the 10 handle nodes. All are draggable via native pointer events,
    // not Konva draggable.
    const handleKinds: DistortNodeKind[] = [
      'topLeft',
      'topRight',
      'bottomLeft',
      'bottomRight',
      'topMid',
      'topMidIn',
      'topMidOut',
      'bottomMid',
      'bottomMidIn',
      'bottomMidOut',
    ];

    for (const kind of handleKinds) {
      const node: Konva.Shape = new KonvaDefault.Circle({
        radius: dims().anchorRadius,
        ...commonShapeProps({ x: 0, y: 0 }),
      });
      // Reveal/hide Bezier arms on mid anchor click; clear active on corner click.
      node.on('click tap', () => {
        const owner = midOwner(kind);
        const set = setActiveIndexRef.current;
        if (owner) set(owner);
        else set(null);
      });
      // Hover cursor: set "move" on mouseenter, "default" on mouseleave.
      // These fire only on enter/leave (not per-move), so the Konva
      // _fireAndBubble cost is paid once per transition, not per frame.
      node.on('mouseenter', () => {
        if (distortDragState.active) return;
        const stage = node.getStage();
        if (stage?.container()) stage.container().style.cursor = 'move';
      });
      node.on('mouseleave', () => {
        if (distortDragState.active) return;
        const stage = node.getStage();
        resetStageCursor(stage);
      });
      // Begin imperative drag on pointerdown — set origin + distortDragState.active.
      node.on('pointerdown', (e) => {
        e.cancelBubble = true;
        const owner = midOwner(kind);
        const set = setActiveIndexRef.current;
        if (owner) set(owner);
        else set(null);
        const base = displayPointsRef.current;
        if (!base) return;
        const vector = getDistortVector(base, kind);
        if (!vector) return;
        const stage = node.getStage();
        if (!stage) return;
        const ptr = stage.getPointerPosition();
        if (!ptr) return;
        if (stage.container()) stage.container().style.cursor = 'move';
        distortDragState.active = true;
        distortDragState.activeLayerId = layerIdRef.current ?? null;
        distortDragState.justDragged = false;
        distortDragRef.current = {
          kind,
          pointerAbs: { x: ptr.x, y: ptr.y },
          originalVector: { ...vector },
        };
        // Mute all handle nodes during drag so Konva's Stage pointermove DOM
        // handler skips hit-testing + event bubbling to them (saves per-move
        // dispatch). The capture listener on stage.content drives the drag.
        for (const [, hn] of handleNodeRegistry.current) {
          if (hn) hn.listening(false);
        }
        for (const [, ex] of extraNodesRef.current) {
          ex.pointNode.listening(false);
          ex.inNode.listening(false);
          ex.outNode.listening(false);
        }
        outlineLine.listening(false);
        // Attach the capture-phase drag driver to the Stage's DOM content.
        // Capture phase runs before Konva's bubble-phase listener; we
        // stopImmediatePropagation so Konva's hit-testing + _fireAndBubble +
        // React processDispatchQueue/batchedUpdates never run (the measured
        // 43% CPU bottleneck). We call setPointersPositions ourselves so
        // getPointerPosition returns scene coords.
        const content = (stage as unknown as { content?: HTMLElement }).content;
        if (content) {
          content.addEventListener('pointermove', onCapturePointerMove, captureOpts);
        }
        window.addEventListener('pointerup', onWindowPointerUp, { once: true });
      });
      handleNodeRegistry.current.set(kind, node);
      group.add(node);
    }

    // Helper to ensure extra knot nodes exist and attach events.
    const ensureExtraNodes = () => {
      const base = displayPointsRef.current;
      if (!base) return;
      const extras = base.extraKnots ?? [];
      // Create missing
      for (const knot of extras) {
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
        const activate = () => {
          activeIndexRef.current = `extra:${knot.id}`;
          setActiveIndex(`extra:${knot.id}`);
        };
        const attachHover = (node: Konva.Shape) => {
          node.on('mouseenter', () => {
            if (distortDragState.active) return;
            const stage = node.getStage();
            if (stage?.container()) stage.container().style.cursor = 'move';
          });
          node.on('mouseleave', () => {
            if (distortDragState.active) return;
            const stage = node.getStage();
            resetStageCursor(stage);
          });
        };
        const attachDrag = (
          node: Konva.Shape,
          kind: DistortNodeKind,
          getVector: () => Point | null,
        ) => {
          node.on('click tap', (e) => {
            const ce = e as unknown as { cancelBubble?: boolean };
            if (ce.cancelBubble !== undefined) ce.cancelBubble = true;
            activate();
          });
          node.on('pointerdown', (e) => {
            (e as unknown as { cancelBubble?: boolean }).cancelBubble = true;
            activate();
            const baseNow = displayPointsRef.current;
            if (!baseNow) return;
            const vec = getVector();
            if (!vec) return;
            const stage = node.getStage();
            if (!stage) return;
            const ptr = stage.getPointerPosition();
            if (!ptr) return;
            if (stage.container()) stage.container().style.cursor = 'move';
            distortDragState.active = true;
            distortDragState.activeLayerId = layerIdRef.current ?? null;
            distortDragState.justDragged = false;
            distortDragRef.current = {
              kind,
              pointerAbs: { x: ptr.x, y: ptr.y },
              originalVector: { ...vec },
            };
            for (const [, hn] of handleNodeRegistry.current) if (hn) hn.listening(false);
            for (const [, ex] of extraNodesRef.current) {
              ex.pointNode.listening(false);
              ex.inNode.listening(false);
              ex.outNode.listening(false);
            }
            outlineLine.listening(false);
            const content = (stage as unknown as { content?: HTMLElement }).content;
            if (content) content.addEventListener('pointermove', onCapturePointerMove, captureOpts);
            window.addEventListener('pointerup', onWindowPointerUp, { once: true });
          });
          attachHover(node);
        };
        attachDrag(pointNode, `extra:${knot.id}` as DistortNodeKind, () => {
          const b = displayPointsRef.current?.extraKnots?.find((k) => k.id === knot.id);
          return b ? b.point : null;
        });
        attachDrag(inNode, `extra:${knot.id}:in` as DistortNodeKind, () => {
          const b = displayPointsRef.current?.extraKnots?.find((k) => k.id === knot.id);
          return b ? b.handleIn : null;
        });
        attachDrag(outNode, `extra:${knot.id}:out` as DistortNodeKind, () => {
          const b = displayPointsRef.current?.extraKnots?.find((k) => k.id === knot.id);
          return b ? b.handleOut : null;
        });
        // Click on point also activates; diamonds already have click via attachDrag.
        pointNode.on('click tap', (e) => {
          (e as unknown as { cancelBubble?: boolean }).cancelBubble = true;
          activate();
        });
        // Double-click on an inserted knot removes it (delete gesture).
        pointNode.on('dblclick dbltap', (e) => {
          if (!showHandlesRef.current) return;
          const base = displayPointsRef.current;
          if (!base) return;
          (e as unknown as { cancelBubble?: boolean }).cancelBubble = true;
          const current = base.extraKnots ?? [];
          const nextExtras = current.filter((k) => k.id !== knot.id);
          if (nextExtras.length === current.length) return;
          const next: DistortPoints = { ...base, extraKnots: nextExtras };
          setDisplayPoints(next);
          livePointsRef.current = next;
          activeIndexRef.current = null;
          setActiveIndex(null);
          if (commitRef.current) commitRef.current(next);
          group.getLayer()?.batchDraw();
          distortDragState.fastPathCallback?.();
        });
        extraNodesRef.current.set(knot.id, { pointNode, inNode, outNode, armLine });
        group.add(armLine);
        group.add(pointNode);
        group.add(inNode);
        group.add(outNode);
      }
      // Remove stale
      for (const [id, nodes] of Array.from(extraNodesRef.current.entries())) {
        if (!extras.find((k) => k.id === id)) {
          nodes.pointNode.destroy();
          nodes.inNode.destroy();
          nodes.outNode.destroy();
          nodes.armLine.destroy();
          extraNodesRef.current.delete(id);
          if (activeIndexRef.current === `extra:${id}`) {
            activeIndexRef.current = null;
            setActiveIndex(null);
          }
        }
      }
    };

    // Sync imperative node positions + outline + arm visibility whenever the
    // effect's deps change (displayPoints, activeIndex, knotDims, showHandles).
    const syncImperative = () => {
      const base = displayPointsRef.current;
      if (!base) return;
      ensureExtraNodes();
      const outline = buildDistortOutline(base);
      outlineLine.points(buildDistortOutlinePoints(outline));
      const zz = Math.max(zoomRef.current ?? 1, 0.0001);
      outlineLine.hitStrokeWidth(scaleWarpKnotCanvas(14, zz));
      outlineLine.strokeWidth(1.4 / zz);
      topArmLine.strokeWidth(1.4 / zz);
      bottomArmLine.strokeWidth(1.4 / zz);
      const reg = handleNodeRegistry.current;
      const setNode = (k: DistortNodeKind, p: Point) => {
        const n = reg.get(k);
        if (n) {
          n.x(p.x);
          n.y(p.y);
        }
      };
      setNode('topLeft', base.topLeft);
      setNode('topRight', base.topRight);
      setNode('bottomLeft', base.bottomLeft);
      setNode('bottomRight', base.bottomRight);
      setNode('topMid', base.topMid.point);
      setNode('topMidIn', {
        x: base.topMid.point.x + base.topMid.handleIn.x,
        y: base.topMid.point.y + base.topMid.handleIn.y,
      });
      setNode('topMidOut', {
        x: base.topMid.point.x + base.topMid.handleOut.x,
        y: base.topMid.point.y + base.topMid.handleOut.y,
      });
      setNode('bottomMid', base.bottomMid.point);
      setNode('bottomMidIn', {
        x: base.bottomMid.point.x + base.bottomMid.handleIn.x,
        y: base.bottomMid.point.y + base.bottomMid.handleIn.y,
      });
      setNode('bottomMidOut', {
        x: base.bottomMid.point.x + base.bottomMid.handleOut.x,
        y: base.bottomMid.point.y + base.bottomMid.handleOut.y,
      });
      updateArmLine(armLineRegistry.current, 'topMid', base.topMid);
      updateArmLine(armLineRegistry.current, 'bottomMid', base.bottomMid);
      // Outline + arm line visibility follows showHandles + transform mode.
      const isTransform = base.mode === 'transform';
      const outlineVisible = showHandlesRef.current && isTransform;
      outlineLine.visible(outlineVisible);
      outlineLine.listening(outlineVisible);
      topArmLine.visible(outlineVisible);
      bottomArmLine.visible(outlineVisible);
      // Update radii to match current zoom.
      for (const [, n] of reg) {
        if (!n) continue;
        if (n instanceof KonvaDefault.Circle) n.radius(dims().anchorRadius);
        n.strokeWidth(dims().strokeWidth);
        if ('shadowBlur' in n) {
          n.shadowBlur(dims().shadowBlur);
          n.shadowOffsetY(dims().shadowOffsetY);
        }
      }
      // Handle visibility follows showHandles + transform mode.
      const visible = showHandlesRef.current && isTransform;
      for (const [, n] of reg) {
        if (n) n.visible(visible);
      }
      for (const [id, nodes] of extraNodesRef.current) {
        const knot = (base.extraKnots ?? []).find((k) => k.id === id);
        if (!knot) continue;
        updateExtraNodePosition(nodes, knot);
        const isActive = activeIndexRef.current === `extra:${id}`;
        nodes.pointNode.visible(visible);
        nodes.inNode.visible(visible && isActive);
        nodes.outNode.visible(visible && isActive);
        nodes.armLine.visible(visible && isActive);
        nodes.armLine.strokeWidth(1.4 / zz);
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

    // Capture-phase blocker: stop the DOM pointermove/mousemove at the Stage
    // content so neither Konva's bound listener nor React's synthetic dispatch
    // runs during drag. stopImmediatePropagation prevents Konva's own
    // content.addEventListener('pointermove', ...) (registered in bubble phase)
    // from firing — that handler does hit-testing + _fireAndBubble, which
    // triggers React's processDispatchQueue/batchedUpdates (the measured 43%
    // CPU bottleneck). We capture pointer coords + drive the drag entirely in
    // this capture listener (no window listener needed —
    // stopImmediatePropagation blocks bubble so window wouldn't fire anyway).
    const captureOpts: AddEventListenerOptions = { capture: true };

    // Drag move handler — runs in capture phase on stage.content, BEFORE
    // Konva's bubble-phase listener. Feeds pointer position to Konva, computes
    // delta, calls pushDistortPreview, then stops Konva + React from running.
    const onCapturePointerMove = (e: PointerEvent) => {
      const origin = distortDragRef.current;
      if (!origin) return;
      if (!commitRef.current) return;
      const base = displayPointsRef.current;
      if (!base) return;
      const stage = group.getStage();
      if (!stage) return;
      stage.setPointersPositions(e);
      const ptr = stage.getPointerPosition();
      if (!ptr) return;
      e.stopImmediatePropagation();
      const current = distortPreviewRef.current ?? base;
      // stage.getPointerPosition() is viewport-local (canvas × zoom). Divide by
      // Stage scale so delta matches canvas units — same as ArtworkTextSelectionChrome
      // and ArtworkCircleWarpSelectionFrame. Without this the knot moves `zoom`× slower.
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
      const moved = {
        x: origin.originalVector.x + dx,
        y: origin.originalVector.y + dy,
      };
      pushDistortPreview(updateDistortPoints(current, origin.kind, moved));
    };

    const onWindowPointerUp = () => {
      const stage = group.getStage();
      const content = (stage as unknown as { content?: HTMLElement } | null)?.content;
      if (content) {
        content.removeEventListener('pointermove', onCapturePointerMove, captureOpts);
      }
      const origin = distortDragRef.current;
      if (origin) {
        if (distortPreviewRef.current) {
          setDisplayPoints(distortPreviewRef.current);
          livePointsRef.current = distortPreviewRef.current;
        }
        distortDragState.active = false;
        distortDragState.activeLayerId = null;
        distortDragState.justDragged = true;
        distortDragState.onDragEnd?.();
        if (distortPreviewRef.current && commitRef.current) {
          commitRef.current(distortPreviewRef.current);
        }
        distortPreviewRef.current = null;
        distortDragState.previewPoints = null;
        distortDragState.previewBounds = null;
        distortDragState.liveGeometry = null;
        distortDragRef.current = null;
        const dragStage = group.getStage();
        resetStageCursor(dragStage);
        // Re-enable listening on all handle nodes for the next drag.
        for (const [, hn] of handleNodeRegistry.current) {
          if (hn) hn.listening(true);
        }
        for (const [, ex] of extraNodesRef.current) {
          ex.pointNode.listening(true);
          ex.inNode.listening(true);
          ex.outNode.listening(true);
        }
        if (outlineLine) outlineLine.listening(true);
        group.getLayer()?.batchDraw();
      }
    };

    // Initial sync + expose for re-sync on prop changes.
    syncImperative();
    (group as unknown as { _distortSync?: () => void })._distortSync = syncImperative;

    return () => {
      window.removeEventListener('pointerup', onWindowPointerUp);
      const stage = group.getStage();
      const content = (stage as unknown as { content?: HTMLElement } | null)?.content;
      if (content) {
        content.removeEventListener('pointermove', onCapturePointerMove, captureOpts);
      }
      for (const [, n] of handleNodeRegistry.current) n?.destroy();
      handleNodeRegistry.current.clear();
      topArmLine.destroy();
      bottomArmLine.destroy();
      outlineLine.destroy();
      armLineRegistry.current.clear();
      outlineLineRef.current = null;
      (group as unknown as { _distortSync?: () => void })._distortSync = undefined;
    };
  }, []);

  // Re-sync imperative nodes when displayPoints / activeIndex / knotDims /
  // showHandles change (post-mount). The mount effect registered syncImperative
  // on the group; this effect calls it.
  // biome-ignore lint/correctness/useExhaustiveDependencies: deps are intentional re-sync triggers
  useEffect(() => {
    const group = containerGroupRef.current;
    const sync = (group as unknown as { _distortSync?: () => void })?._distortSync;
    sync?.();
  }, [displayPoints, activeIndex, knotDims, showHandles]);

  return (
    <Group x={offsetX} y={offsetY}>
      <Group
        ref={(node) => {
          containerGroupRef.current = node;
        }}
      >
        {/* Outline + arm lines + handle nodes are created imperatively in the
         * mount effect above and added to this group. This react-konva Group
         * exists solely to inherit transforms and host the imperative nodes. */}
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

function updateHandleNode(
  reg: Map<DistortNodeKind, Konva.Shape | null>,
  kind: DistortNodeKind,
  x: number,
  y: number,
): void {
  const node = reg.get(kind);
  if (node) {
    node.x(x);
    node.y(y);
  }
}

function updateArmLine(
  reg: Map<string, Konva.Line | null>,
  key: string,
  knot: DistortMidKnot,
): void {
  const line = reg.get(key);
  if (!line) return;
  const inAbs = { x: knot.point.x + knot.handleIn.x, y: knot.point.y + knot.handleIn.y };
  const outAbs = { x: knot.point.x + knot.handleOut.x, y: knot.point.y + knot.handleOut.y };
  line.points([inAbs.x, inAbs.y, knot.point.x, knot.point.y, outAbs.x, outAbs.y]);
}

function midOwner(kind: DistortNodeKind): 'topMid' | 'bottomMid' | null {
  if (kind === 'topMid' || kind === 'topMidIn' || kind === 'topMidOut') return 'topMid';
  if (kind === 'bottomMid' || kind === 'bottomMidIn' || kind === 'bottomMidOut') return 'bottomMid';
  return null;
}

function getDistortVector(points: DistortPoints, kind: DistortNodeKind): Point | null {
  if (typeof kind === 'string' && kind.startsWith('extra:')) {
    const rest = kind.slice(6);
    const colon = rest.indexOf(':');
    const id = colon >= 0 ? rest.slice(0, colon) : rest;
    const part = colon >= 0 ? rest.slice(colon + 1) : 'point';
    const found = (points.extraKnots ?? []).find((k) => k.id === id);
    if (!found) return null;
    if (part === 'in') return found.handleIn;
    if (part === 'out') return found.handleOut;
    return found.point;
  }
  switch (kind) {
    case 'topLeft':
      return points.topLeft;
    case 'topMid':
      return points.topMid.point;
    case 'topMidIn':
      return points.topMid.handleIn;
    case 'topMidOut':
      return points.topMid.handleOut;
    case 'topRight':
      return points.topRight;
    case 'bottomLeft':
      return points.bottomLeft;
    case 'bottomMid':
      return points.bottomMid.point;
    case 'bottomMidIn':
      return points.bottomMid.handleIn;
    case 'bottomMidOut':
      return points.bottomMid.handleOut;
    case 'bottomRight':
      return points.bottomRight;
  }
  return null;
}

function clampExtraPoint(
  points: DistortPoints,
  edge: 'top' | 'bottom',
  id: string,
  moved: Point,
): Point {
  const chain = buildEdgeChainForInsert(points, edge);
  const idx = chain.findIndex((k) => k.id === id);
  if (idx < 0) return moved;
  return clampKnotInChain(chain, idx, moved, 8);
}

function updateDistortPoints(
  points: DistortPoints,
  kind: DistortNodeKind,
  moved: Point,
): DistortPoints {
  if (typeof kind === 'string' && kind.startsWith('extra:')) {
    const rest = kind.slice(6);
    const colon = rest.indexOf(':');
    const id = colon >= 0 ? rest.slice(0, colon) : rest;
    const part = colon >= 0 ? rest.slice(colon + 1) : 'point';
    const idx = (points.extraKnots ?? []).findIndex((k) => k.id === id);
    if (idx < 0) return points;
    const nextExtras = [...(points.extraKnots ?? [])];
    const cur = nextExtras[idx];
    if (!cur) return points;
    if (part === 'in') {
      nextExtras[idx] = { ...cur, handleIn: moved };
    } else if (part === 'out') {
      nextExtras[idx] = { ...cur, handleOut: moved };
    } else {
      const clamped = clampExtraPoint(points, cur.edge, id, moved);
      nextExtras[idx] = { ...cur, point: clamped };
    }
    return { ...points, extraKnots: nextExtras };
  }
  switch (kind) {
    case 'topLeft':
      return { ...points, topLeft: moved };
    case 'topMid':
      return { ...points, topMid: { ...points.topMid, point: moved } };
    case 'topMidIn':
      return { ...points, topMid: { ...points.topMid, handleIn: moved } };
    case 'topMidOut':
      return { ...points, topMid: { ...points.topMid, handleOut: moved } };
    case 'topRight':
      return { ...points, topRight: moved };
    case 'bottomLeft':
      return { ...points, bottomLeft: moved };
    case 'bottomMid':
      return { ...points, bottomMid: { ...points.bottomMid, point: moved } };
    case 'bottomMidIn':
      return { ...points, bottomMid: { ...points.bottomMid, handleIn: moved } };
    case 'bottomMidOut':
      return { ...points, bottomMid: { ...points.bottomMid, handleOut: moved } };
    case 'bottomRight':
      return { ...points, bottomRight: moved };
  }
  return points;
}

function buildDistortOutline(points: DistortPoints) {
  const w = getDistortPointsWidth(points);
  const env = buildDistortEnvelope(points, w);
  const samples = 60;
  const topFlat: number[] = [];
  const bottomFlat: number[] = [];
  for (let i = 0; i <= samples; i++) {
    const u = i / samples;
    const tp = env.top(u);
    const bp = env.bottom(u);
    topFlat.push(tp.x, tp.y);
    bottomFlat.push(bp.x, bp.y);
  }
  return {
    top: topFlat,
    bottom: bottomFlat,
    left: [points.topLeft.x, points.topLeft.y, points.bottomLeft.x, points.bottomLeft.y],
    right: [points.topRight.x, points.topRight.y, points.bottomRight.x, points.bottomRight.y],
  };
}

function buildDistortOutlinePoints(outline: ReturnType<typeof buildDistortOutline>): number[] {
  const pts: number[] = [];
  pts.push(...outline.top);
  pts.push(outline.right[2], outline.right[3]);
  for (let i = outline.bottom.length - 4; i >= 0; i -= 2) {
    pts.push(outline.bottom[i], outline.bottom[i + 1]);
  }
  return pts;
}
