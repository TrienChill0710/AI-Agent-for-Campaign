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
import {
  waveEditableHandles,
  wavePresetKnotCount,
} from '@makeit-pod/core/artwork/layers/text/warp/engine/wave/wavePresets';
import { sampleWaveBaseline } from '@makeit-pod/core/artwork/layers/text/warp/engine/wave/waveMath';
import type {
  ArtworkTextWaveKnots,
  WaveTextPreset,
} from '@makeit-pod/core/artwork/layers/text/warp/engine/wave/waveTypes';
import { waveDragState } from '@/lib/artwork/warpText/wave/waveDragState';
import {
  clampKnotInChain,
  insertKnotIntoEdge,
  projectOntoPolyline,
  type EdgeChainItem,
} from '@makeit-pod/core/artwork/layers/text/warp/engine/knotEditMath';

const BASELINE_COLOR = '#1188FF';
const HANDLE_FILL = '#FFFFFF';
const HANDLE_HOVER_FILL = '#CCE3FD';
const CONTROL_POLYGON_OPACITY = 0.65;
function armPoints(
  knot: ArtworkTextWaveKnots[number],
  editable: { in: boolean; out: boolean },
): number[] {
  const { point, handleIn, handleOut } = knot;
  return [
    ...(editable.in ? [point.x + handleIn.x, point.y + handleIn.y] : []),
    point.x,
    point.y,
    ...(editable.out ? [point.x + handleOut.x, point.y + handleOut.y] : []),
  ];
}

function baselineBezierPoints(knots: ArtworkTextWaveKnots): number[] {
  if (knots.length === 0) return [];
  const pts = [knots[0].point.x, knots[0].point.y];
  for (let i = 1; i < knots.length; i++) {
    const a = knots[i - 1];
    const b = knots[i];
    pts.push(
      a.point.x + a.handleOut.x,
      a.point.y + a.handleOut.y,
      b.point.x + b.handleIn.x,
      b.point.y + b.handleIn.y,
      b.point.x,
      b.point.y,
    );
  }
  return pts;
}

type WaveNodeKind =
  | { type: 'anchor'; index: number }
  | { type: 'in'; index: number }
  | { type: 'out'; index: number };

interface WaveDragOrigin {
  kind: WaveNodeKind;
  pointerAbs: Point;
  originalVector: Point;
}

interface WaveWarpHandlesProps {
  knots: ArtworkTextWaveKnots;
  /** Active preset — decides which Bezier arms are editable (US-07C AC6). */
  preset: WaveTextPreset;
  showHandles?: boolean;
  showGuide?: boolean;
  rotation?: number;
  flipX?: boolean;
  flipY?: boolean;
  layerId?: string;
  onKnotsCommit?: (next: ArtworkTextWaveKnots) => void;
  /** Canvas zoom factor; knot and line sizes stay constant on screen. */
  zoom?: number;
}

function getWaveVector(knots: ArtworkTextWaveKnots, kind: WaveNodeKind): Point {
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

const MIN_HANDLE_LENGTH = 4;

function keepMinLength(moved: Point, previous: Point): Point {
  const length = Math.hypot(moved.x, moved.y);
  if (length >= MIN_HANDLE_LENGTH) return moved;
  const base = length > 1e-6 ? moved : previous;
  const baseLength = Math.hypot(base.x, base.y);
  if (baseLength < 1e-6) return { x: MIN_HANDLE_LENGTH, y: 0 };
  const ratio = MIN_HANDLE_LENGTH / baseLength;
  return { x: base.x * ratio, y: base.y * ratio };
}

function alignOpposite(moved: Point, opposite: Point): Point {
  const movedLength = Math.hypot(moved.x, moved.y);
  const oppositeLength = Math.hypot(opposite.x, opposite.y);
  if (movedLength < 1e-6 || oppositeLength < 1e-6) return opposite;
  const ratio = -oppositeLength / movedLength;
  return { x: moved.x * ratio, y: moved.y * ratio };
}

function editableHandles(preset: WaveTextPreset, index: number, count: number) {
  const isArchApex =
    preset === 'arch' && count === wavePresetKnotCount('arch') && index > 0 && index < count - 1;
  return isArchApex ? { in: true, out: true } : waveEditableHandles(preset, index, count);
}

// One arm polyline per anchor (handleIn – anchor – handleOut), like Kittl: arms of
// neighbouring anchors are not joined to each other.
function controlPolygonPoints(knots: ArtworkTextWaveKnots, preset: WaveTextPreset): number[][] {
  return knots.map((knot, index) => {
    const editable = editableHandles(preset, index, knots.length);
    const { point, handleIn, handleOut } = knot;
    const pts: number[] = [];
    if (editable.in) pts.push(point.x + handleIn.x, point.y + handleIn.y);
    pts.push(point.x, point.y);
    if (editable.out) pts.push(point.x + handleOut.x, point.y + handleOut.y);
    return pts;
  });
}

// Clone + patch a single node. Anchor moves are absolute; handle moves are the new
// relative offset. Dragging one bezier arm mirrors the opposite (handleOut =
// −handleIn) to keep a smooth C1 tangent through the anchor. Like Kittl, arms stay rigid
// even when they overshoot a neighbour and fold the path.
function updateWaveKnots(
  knots: ArtworkTextWaveKnots,
  kind: WaveNodeKind,
  moved: Point,
): ArtworkTextWaveKnots {
  const next = knots.map((k) => ({
    point: { ...k.point },
    handleIn: { ...k.handleIn },
    handleOut: { ...k.handleOut },
  })) as ArtworkTextWaveKnots;
  const knot = next[kind.index];
  if (kind.type === 'anchor') {
    knot.point = moved;
  } else if (kind.type === 'in') {
    knot.handleIn = keepMinLength(moved, knot.handleIn);
    knot.handleOut = alignOpposite(knot.handleIn, knot.handleOut);
  } else {
    knot.handleOut = keepMinLength(moved, knot.handleOut);
    knot.handleIn = alignOpposite(knot.handleOut, knot.handleIn);
  }
  return next;
}

/** Wave baseline handles: blue guide curve + 6 anchor dots + Bezier arms.
 * Created imperatively via `new Konva.Circle()` / `new Konva.RegularPolygon()`
 * in a `useEffect`. Drag is driven by a capture-phase `pointermove` listener on
 * `stage.content` DOM with `stopImmediatePropagation`, bypassing react-konva's
 * per-pointermove React synthetic event dispatch. Only dragEnd commits to the
 * store; click of an anchor reveals its Bezier arms. */
export function WaveWarpHandles({
  knots,
  preset,
  showHandles = false,
  showGuide = false,
  rotation = 0,
  flipX = false,
  flipY = false,
  layerId,
  onKnotsCommit,
  zoom = 1,
}: WaveWarpHandlesProps): React.ReactElement {
  // Knot and line sizes are divided by zoom so they stay constant on screen.
  const zz = Math.max(zoom, 0.0001);
  const knotDims: KnotDims = useMemo(
    () => ({
      anchorRadius: 6 / zz,
      handleRadius: 6 / zz,
      strokeWidth: 1.5 / zz,
      shadowBlur: 0,
      shadowOffsetY: 0,
      baselineWidth: 1.5 / zz,
      armWidth: 1 / zz,
      hitWidth: 14 / zz,
    }),
    [zz],
  );
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [displayKnots, setDisplayKnots] = useState<ArtworkTextWaveKnots>(knots);
  const dragRef = useRef<WaveDragOrigin | null>(null);
  const previewRef = useRef<ArtworkTextWaveKnots | null>(null);
  const liveKnotsRef = useRef<ArtworkTextWaveKnots>(knots);
  if (!waveDragState.active) liveKnotsRef.current = displayKnots;

  const containerGroupRef = useRef<Konva.Group | null>(null);
  const baselineLineRef = useRef<Konva.Line | null>(null);
  const controlPolygonRef = useRef<Konva.Shape | null>(null);
  const handleNodeRegistry = useRef<Map<string, Konva.Shape | null>>(new Map());
  const armLineRegistry = useRef<Map<number, Konva.Line | null>>(new Map());

  // Stable config refs so the imperative effect reads fresh props without
  // re-subscribing.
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
  const showHandlesRef = useRef(showHandles);
  showHandlesRef.current = showHandles;
  const showGuideRef = useRef(showGuide);
  showGuideRef.current = showGuide;
  const activeIndexRef = useRef(activeIndex);
  activeIndexRef.current = activeIndex;
  const setActiveIndexRef = useRef(setActiveIndex);
  setActiveIndexRef.current = setActiveIndex;
  const displayKnotsRef = useRef(displayKnots);
  displayKnotsRef.current = displayKnots;
  const presetRef = useRef(preset);
  presetRef.current = preset;
  const knotDimsRef = useRef(knotDims);
  knotDimsRef.current = knotDims;
  const zoomRef = useRef(zoom);
  zoomRef.current = zoom;

  useEffect(() => {
    if (!waveDragState.active) {
      setDisplayKnots(knots);
      liveKnotsRef.current = knots;
    }
  }, [knots]);

  useEffect(() => {
    if (!showHandles) setActiveIndex(null);
  }, [showHandles]);

  const pushPreview = (next: ArtworkTextWaveKnots) => {
    previewRef.current = next;
    waveDragState.previewKnots = next;
    liveKnotsRef.current = next;
    // Imperatively update the baseline Line via Konva ref.
    if (baselineLineRef.current) {
      baselineLineRef.current.points(baselineBezierPoints(next));
    }
    controlPolygonRef.current?.setAttr('segments', controlPolygonPoints(next, presetRef.current));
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
    // Imperatively update Bezier arm lines for active anchors.
    for (const [index, line] of armLineRegistry.current) {
      if (!line) continue;
      const knot = next[index];
      if (!knot) continue;
      line.points(armPoints(knot, editableHandles(presetRef.current, index, next.length)));
    }
    containerGroupRef.current?.getLayer()?.batchDraw();
    waveDragState.fastPathCallback?.();
  };
  const pushPreviewRef = useRef(pushPreview);
  pushPreviewRef.current = pushPreview;

  useEffect(() => {
    if (!layerId) return;
    const entry = {
      layerId,
      push: (next: ArtworkTextWaveKnots) => pushPreviewRef.current(next),
      clear: () => {
        previewRef.current = null;
      },
    };
    waveDragState.externalPreview = entry;
    return () => {
      if (waveDragState.externalPreview === entry) waveDragState.externalPreview = null;
    };
  }, [layerId]);

  // Imperative node creation + drag wiring. Runs once on mount.
  // biome-ignore lint/correctness/useExhaustiveDependencies: intentionally run once; drag handlers read fresh props via refs
  useEffect(() => {
    const group = containerGroupRef.current;
    if (!group) return;

    // Baseline line — listening when transform mode so double-click can insert
    // a main knot on the baseline. A single click on the stroke swallows the
    // event (no board select / typing start) and just deselects the active knot.
    const baselineLine = new KonvaDefault.Line({
      bezier: true,
      stroke: BASELINE_COLOR,
      strokeWidth: 1.5,
      opacity: 1,
      listening: true,
      hitStrokeWidth: 14,
    });
    baselineLineRef.current = baselineLine;
    group.add(baselineLine);

    const controlPolygon = new KonvaDefault.Shape({
      stroke: BASELINE_COLOR,
      opacity: CONTROL_POLYGON_OPACITY,
      listening: false,
      sceneFunc: (ctx, shape) => {
        const segments = (shape.getAttr('segments') as number[][] | undefined) ?? [];
        ctx.beginPath();
        for (const pts of segments) {
          if (pts.length < 4) continue;
          ctx.moveTo(pts[0], pts[1]);
          for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
        }
        ctx.strokeShape(shape);
      },
    });
    controlPolygonRef.current = controlPolygon;
    group.add(controlPolygon);

    const clampMovedAnchor = (k: ArtworkTextWaveKnots, index: number, moved: Point): Point => {
      if (k.length <= wavePresetKnotCount(presetRef.current)) return moved;
      if (index <= 0 || index >= k.length - 1) return moved;
      const chain: EdgeChainItem[] = k.map((kk, i) => ({
        id: `${i}`,
        point: kk.point,
        handleIn: kk.handleIn,
        handleOut: kk.handleOut,
      }));
      return clampKnotInChain(chain, index, moved, 2);
    };

    const handleBaselineDblClick = (e: Konva.KonvaEventObject<MouseEvent>) => {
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
      const pts: Point[] = [];
      for (let i = 0; i <= 40; i++) {
        pts.push(sampleWaveBaseline(base, i / 40));
      }
      const hit = projectOntoPolyline(local, pts);
      if (!hit) return;
      const zz = Math.max(zoomRef.current ?? 1, 0.0001);
      const hitW = scaleWarpKnotCanvas(14, zz);
      if (hit.dist > hitW) return;
      (e as unknown as { cancelBubble?: boolean }).cancelBubble = true;
      const chain: EdgeChainItem[] = base.map((k, i) => ({
        id: `${i}`,
        point: { ...k.point },
        handleIn: { ...k.handleIn },
        handleOut: { ...k.handleOut },
      }));
      const inserted = insertKnotIntoEdge(chain, hit.point);
      if (!inserted) return;
      // Scale the new knot's handles to match the preset formula (baseline_width / 6),
      // keeping the de Casteljau tangent direction. For zero handles (e.g. angle
      // preset straight line), use the segment direction.
      const baselineWidth = Math.abs(base[base.length - 1].point.x - base[0].point.x);
      const minHandleLen = Math.max(24, baselineWidth / 6);
      const nk = inserted.next[inserted.newIndex];
      if (nk) {
        const inLen = Math.hypot(nk.handleIn.x, nk.handleIn.y);
        const outLen = Math.hypot(nk.handleOut.x, nk.handleOut.y);
        if (inLen < 1e-6 || outLen < 1e-6) {
          const leftN = inserted.next[inserted.newIndex - 1];
          const rightN = inserted.next[inserted.newIndex + 1];
          if (leftN && rightN) {
            const dx = rightN.point.x - leftN.point.x;
            const dy = rightN.point.y - leftN.point.y;
            const len = Math.hypot(dx, dy) || 1;
            nk.handleIn = { x: (-dx / len) * minHandleLen, y: (-dy / len) * minHandleLen };
            nk.handleOut = { x: (dx / len) * minHandleLen, y: (dy / len) * minHandleLen };
          }
        } else {
          if (inLen < minHandleLen) {
            const scale = minHandleLen / inLen;
            nk.handleIn = { x: nk.handleIn.x * scale, y: nk.handleIn.y * scale };
          }
          if (outLen < minHandleLen) {
            const scale = minHandleLen / outLen;
            nk.handleOut = { x: nk.handleOut.x * scale, y: nk.handleOut.y * scale };
          }
        }
      }
      const next = inserted.next.map((i) => ({
        point: { ...i.point },
        handleIn: { ...i.handleIn },
        handleOut: { ...i.handleOut },
      })) as ArtworkTextWaveKnots;
      setDisplayKnots(next);
      liveKnotsRef.current = next;
      activeIndexRef.current = inserted.newIndex;
      setActiveIndexRef.current(inserted.newIndex);
      if (commitRef.current) commitRef.current(next);
      if (baselineLineRef.current) {
        baselineLineRef.current.points(baselineBezierPoints(next));
      }
      controlPolygonRef.current?.setAttr('segments', controlPolygonPoints(next, presetRef.current));
      group.getLayer()?.batchDraw();
      waveDragState.fastPathCallback?.();
    };
    baselineLine.on('click tap', (e) => {
      if (!showHandlesRef.current) return;
      if (!displayKnotsRef.current) return;
      (e as unknown as { cancelBubble?: boolean }).cancelBubble = true;
      activeIndexRef.current = null;
      setActiveIndexRef.current(null);
    });
    baselineLine.on('dblclick dbltap', handleBaselineDblClick);

    const dims = () => knotDimsRef.current;
    const commonShapeProps = () =>
      ({
        fill: HANDLE_FILL,
        stroke: BASELINE_COLOR,
        strokeWidth: dims().strokeWidth,
        shadowEnabled: false,
        shadowBlur: dims().shadowBlur,
        shadowOffsetY: dims().shadowOffsetY,
      }) as const;

    const captureOpts: AddEventListenerOptions = { capture: true };

    const onCapturePointerMove = (e: PointerEvent) => {
      const origin = dragRef.current;
      if (!origin) return;
      if (!commitRef.current) return;
      const stage = group.getStage();
      if (!stage) return;
      stage.setPointersPositions(e);
      const ptr = stage.getPointerPosition();
      if (!ptr) return;
      e.stopImmediatePropagation();
      const base = displayKnotsRef.current;
      const current = previewRef.current ?? liveKnotsRef.current ?? base;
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
      let dx = unrotated.x * (flipXRef.current ? -1 : 1);
      let dy = unrotated.y * (flipYRef.current ? -1 : 1);
      if (e.shiftKey) {
        if (Math.abs(dx) > Math.abs(dy)) dy = 0;
        else dx = 0;
      }
      const moved = { x: origin.originalVector.x + dx, y: origin.originalVector.y + dy };
      const target =
        origin.kind.type === 'anchor' ? clampMovedAnchor(current, origin.kind.index, moved) : moved;
      pushPreview(updateWaveKnots(current, origin.kind, target));
    };

    const onWindowPointerUp = () => {
      const stage = group.getStage();
      const content = (stage as unknown as { content?: HTMLElement } | null)?.content;
      if (content) {
        content.removeEventListener('pointermove', onCapturePointerMove, captureOpts);
      }
      const origin = dragRef.current;
      if (origin) {
        if (previewRef.current) {
          setDisplayKnots(previewRef.current);
          liveKnotsRef.current = previewRef.current;
        }
        waveDragState.active = false;
        waveDragState.activeLayerId = null;
        waveDragState.justDragged = true;
        waveDragState.onDragEnd?.();
        if (previewRef.current && commitRef.current) commitRef.current(previewRef.current);
        previewRef.current = null;
        waveDragState.previewKnots = null;
        waveDragState.previewBounds = null;
        waveDragState.liveGeometry = null;
        dragRef.current = null;
        const dragStage = group.getStage();
        resetStageCursor(dragStage);
        for (const [, hn] of handleNodeRegistry.current) {
          if (hn) hn.listening(true);
        }
        group.getLayer()?.batchDraw();
      }
    };

    // Create/destroy handle nodes to match the CURRENT knot count. The count is
    // fixed per preset (2–3) but grows when the user double-clicks the baseline
    // to insert a knot — so nodes are added/removed on demand.
    const createKnotNodes = (index: number) => {
      // Arm line for this anchor (listening=false).
      const armLine = new KonvaDefault.Line({
        stroke: BASELINE_COLOR,
        strokeWidth: 1,
        opacity: 0.55,
        listening: false,
      });
      armLineRegistry.current.set(index, armLine);
      group.add(armLine);

      // Anchor circle.
      const anchorNode = new KonvaDefault.Circle({
        radius: dims().anchorRadius,
        x: 0,
        y: 0,
        ...commonShapeProps(),
      });
      const anchorKind: WaveNodeKind = { type: 'anchor', index };
      anchorNode.on('click tap', () => {
        setActiveIndexRef.current(index);
      });
      // Double-click on an inserted (interior) knot removes it — delete gesture.
      anchorNode.on('dblclick dbltap', (e) => {
        (e as unknown as { cancelBubble?: boolean }).cancelBubble = true;
        if (!showHandlesRef.current) return;
        const baseNow = displayKnotsRef.current;
        if (!baseNow || !commitRef.current) return;
        if (baseNow.length <= wavePresetKnotCount(presetRef.current)) return;
        if (index === 0 || index === baseNow.length - 1) return;
        const next = baseNow.filter((_, i) => i !== index) as ArtworkTextWaveKnots;
        setDisplayKnots(next);
        liveKnotsRef.current = next;
        previewRef.current = null;
        activeIndexRef.current = null;
        setActiveIndexRef.current(null);
        commitRef.current(next);
        group.getLayer()?.batchDraw();
        waveDragState.fastPathCallback?.();
      });
      anchorNode.on('mouseenter', () => {
        if (waveDragState.active) return;
        const stage = anchorNode.getStage();
        if (stage?.container()) stage.container().style.cursor = 'move';
        anchorNode.fill(HANDLE_HOVER_FILL);
        group.getLayer()?.batchDraw();
      });
      anchorNode.on('mouseleave', () => {
        if (waveDragState.active) return;
        const stage = anchorNode.getStage();
        resetStageCursor(stage);
        anchorNode.fill(HANDLE_FILL);
        group.getLayer()?.batchDraw();
      });
      anchorNode.on('pointerdown', (e) => {
        e.cancelBubble = true;
        setActiveIndexRef.current(index);
        const vector = getWaveVector(liveKnotsRef.current, anchorKind);
        const stage = anchorNode.getStage();
        if (!stage) return;
        const ptr = stage.getPointerPosition();
        if (!ptr) return;
        if (stage.container()) stage.container().style.cursor = 'move';
        waveDragState.active = true;
        waveDragState.activeLayerId = layerIdRef.current ?? null;
        waveDragState.justDragged = false;
        dragRef.current = {
          kind: anchorKind,
          pointerAbs: { x: ptr.x, y: ptr.y },
          originalVector: { ...vector },
        };
        for (const [, hn] of handleNodeRegistry.current) {
          if (hn) hn.listening(false);
        }
        const content = (stage as unknown as { content?: HTMLElement }).content;
        if (content) {
          content.addEventListener('pointermove', onCapturePointerMove, captureOpts);
        }
        window.addEventListener('pointerup', onWindowPointerUp, { once: true });
      });
      handleNodeRegistry.current.set(`anchor-${index}`, anchorNode);
      group.add(anchorNode);

      // Bezier arm handles (diamonds) — in + out.
      for (const armType of ['in', 'out'] as const) {
        const armNode = new KonvaDefault.Circle({
          radius: dims().handleRadius,
          x: 0,
          y: 0,
          ...commonShapeProps(),
        });
        const armKind: WaveNodeKind = { type: armType, index };
        armNode.on('mouseenter', () => {
          if (waveDragState.active) return;
          const stage = armNode.getStage();
          if (stage?.container()) stage.container().style.cursor = 'move';
          armNode.fill(HANDLE_HOVER_FILL);
          group.getLayer()?.batchDraw();
        });
        armNode.on('mouseleave', () => {
          if (waveDragState.active) return;
          const stage = armNode.getStage();
          resetStageCursor(stage);
          armNode.fill(HANDLE_FILL);
          group.getLayer()?.batchDraw();
        });
        armNode.on('pointerdown', (e) => {
          e.cancelBubble = true;
          setActiveIndexRef.current(index);
          const vector = getWaveVector(liveKnotsRef.current, armKind);
          const stage = armNode.getStage();
          if (!stage) return;
          const ptr = stage.getPointerPosition();
          if (!ptr) return;
          if (stage.container()) stage.container().style.cursor = 'move';
          waveDragState.active = true;
          waveDragState.activeLayerId = layerIdRef.current ?? null;
          waveDragState.justDragged = false;
          dragRef.current = {
            kind: armKind,
            pointerAbs: { x: ptr.x, y: ptr.y },
            originalVector: { ...vector },
          };
          for (const [, hn] of handleNodeRegistry.current) {
            if (hn) hn.listening(false);
          }
          const content = (stage as unknown as { content?: HTMLElement }).content;
          if (content) {
            content.addEventListener('pointermove', onCapturePointerMove, captureOpts);
          }
          window.addEventListener('pointerup', onWindowPointerUp, { once: true });
        });
        handleNodeRegistry.current.set(`${armType}-${index}`, armNode);
        group.add(armNode);
      }
    };
    const destroyKnotNodes = (index: number) => {
      const armLine = armLineRegistry.current.get(index);
      armLine?.destroy();
      armLineRegistry.current.delete(index);
      const anchor = handleNodeRegistry.current.get(`anchor-${index}`);
      anchor?.destroy();
      handleNodeRegistry.current.delete(`anchor-${index}`);
      for (const armType of ['in', 'out'] as const) {
        const n = handleNodeRegistry.current.get(`${armType}-${index}`);
        n?.destroy();
        handleNodeRegistry.current.delete(`${armType}-${index}`);
      }
    };
    let nodeCount = 0;
    const ensureKnotNodes = () => {
      const base = displayKnotsRef.current;
      if (!base) return;
      while (nodeCount < base.length) {
        createKnotNodes(nodeCount);
        nodeCount += 1;
      }
      while (nodeCount > base.length) {
        nodeCount -= 1;
        destroyKnotNodes(nodeCount);
      }
    };

    // Sync imperative node positions + visibility.
    const syncImperative = () => {
      const base = displayKnotsRef.current;
      if (!base) return;
      ensureKnotNodes();
      const reg = handleNodeRegistry.current;
      const p = presetRef.current;
      // Baseline points.
      if (baselineLineRef.current) {
        baselineLineRef.current.points(baselineBezierPoints(base));
        controlPolygonRef.current?.setAttr('segments', controlPolygonPoints(base, p));
        controlPolygonRef.current?.strokeWidth(dims().baselineWidth);
        baselineLineRef.current.strokeWidth(dims().baselineWidth);
        baselineLineRef.current.hitStrokeWidth(dims().hitWidth);
      }
      for (let index = 0; index < base.length; index++) {
        const knot = base[index];
        const anchor = reg.get(`anchor-${index}`);
        if (anchor) {
          anchor.x(knot.point.x);
          anchor.y(knot.point.y);
        }
        const editable = editableHandles(p, index, base.length);
        // Arm line.
        const armLine = armLineRegistry.current.get(index);
        if (armLine) {
          armLine.points(armPoints(knot, editable));
          armLine.strokeWidth(dims().armWidth);
          armLine.visible(false);
        }
        // In handle.
        const inNode = reg.get(`in-${index}`);
        if (inNode) {
          inNode.x(knot.point.x + knot.handleIn.x);
          inNode.y(knot.point.y + knot.handleIn.y);
          inNode.visible(showHandlesRef.current && editable.in);
          if (inNode instanceof KonvaDefault.Circle) inNode.radius(dims().handleRadius);
          inNode.strokeWidth(dims().strokeWidth);
          inNode.shadowBlur(dims().shadowBlur);
          inNode.shadowOffsetY(dims().shadowOffsetY);
        }
        // Out handle.
        const outNode = reg.get(`out-${index}`);
        if (outNode) {
          outNode.x(knot.point.x + knot.handleOut.x);
          outNode.y(knot.point.y + knot.handleOut.y);
          outNode.visible(showHandlesRef.current && editable.out);
          if (outNode instanceof KonvaDefault.Circle) outNode.radius(dims().handleRadius);
          outNode.strokeWidth(dims().strokeWidth);
          outNode.shadowBlur(dims().shadowBlur);
          outNode.shadowOffsetY(dims().shadowOffsetY);
        }
        // Anchor.
        if (anchor) {
          if (anchor instanceof KonvaDefault.Circle) anchor.radius(dims().anchorRadius);
          anchor.strokeWidth(dims().strokeWidth);
          anchor.shadowBlur(dims().shadowBlur);
          anchor.shadowOffsetY(dims().shadowOffsetY);
          anchor.visible(showHandlesRef.current);
        }
      }
      if (baselineLineRef.current) {
        baselineLineRef.current.visible(showHandlesRef.current || showGuideRef.current);
        baselineLineRef.current.listening(showHandlesRef.current);
        controlPolygonRef.current?.visible(showHandlesRef.current);
      }
      group.getLayer()?.batchDraw();
    };

    syncImperative();
    (group as unknown as { _waveSync?: () => void })._waveSync = syncImperative;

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
      baselineLine.destroy();
      baselineLineRef.current = null;
      controlPolygon.destroy();
      controlPolygonRef.current = null;
      (group as unknown as { _waveSync?: () => void })._waveSync = undefined;
    };
  }, []);

  // Re-sync imperative nodes when props change.
  // biome-ignore lint/correctness/useExhaustiveDependencies: deps are intentional re-sync triggers
  useEffect(() => {
    const group = containerGroupRef.current;
    const sync = (group as unknown as { _waveSync?: () => void })?._waveSync;
    sync?.();
  }, [displayKnots, activeIndex, knotDims, showHandles, showGuide, preset]);

  return (
    <Group>
      <Group
        ref={(node) => {
          containerGroupRef.current = node;
        }}
      >
        {/* Baseline + arm lines + handle nodes are created imperatively in the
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
  baselineWidth: number;
  armWidth: number;
  hitWidth: number;
}
