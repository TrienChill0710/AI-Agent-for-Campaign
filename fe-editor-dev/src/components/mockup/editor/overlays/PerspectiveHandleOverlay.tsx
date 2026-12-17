'use client';

import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
} from 'react';
import { Circle, Line } from 'react-konva';
import type Konva from 'konva';
import type { PerspectiveCornerQuad, PrintAreaData } from '@makeit-pod/core/mockup/model/mockup';
import { useMockupEditorStore, usePerspectiveSessionStore } from '@/stores/mockup';
import {
  projectCorners,
  inferParamsFromCorners,
  PERSPECTIVE_RELAXED_INFER_BOUNDS,
} from '@makeit-pod/core/shared/geometry/perspectiveProjection';
import type {
  Pt2D,
  PerspectiveParams,
} from '@makeit-pod/core/shared/geometry/perspectiveProjection';
import { getPerspectiveParams } from '@makeit-pod/core/mockup/transform/printAreaPerspectiveGeometry';
import {
  getPrintAreaLocalFrame,
  getPrintAreaLocalPerspectiveCorners,
  layerLocalPointToNodeLocal,
  nodeLocalPointToTargetLayerLocal,
  nodeLocalQuadToTargetLayerLocal,
} from '@/lib/editor/perspectiveKonvaSpace';
import {
  PA_HANDLE_BRAND,
  PA_HANDLE_FILL,
  PA_CORNER_ANCHOR,
  PA_CORNER_STROKE_WIDTH,
  PA_TRANSFORM_BORDER_WIDTH,
} from '@/lib/editor/printAreaHandleStyles';

const INFER_STEPS_DURING_DRAG = 60;
const INFER_STEPS_DRAG_SEED = 36;
const DRAG_FEASIBILITY_BINARY_ITERS = 14;
const MIN_CORNER_DISTANCE = 20;
const CROSS_EPSILON = 1e-4;

const OUTLINE_INITIAL_POINTS = [0, 0, 0, 0, 0, 0, 0, 0];

export type PerspectiveHandleOverlayHandle = { refresh: () => void };

interface Props {
  printArea: PrintAreaData;
  stageRef: React.RefObject<Konva.Stage | null>;
}

type CornerIdx = 0 | 1 | 2 | 3;

type PerspectiveFrame = {
  node: Konva.Rect | null;
  w: number;
  h: number;
};

function cross(a: Pt2D, b: Pt2D, c: Pt2D) {
  return (b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x);
}

function hasMinimumCornerSpacing(corners: [Pt2D, Pt2D, Pt2D, Pt2D], minDistance: number) {
  const minDistanceSq = minDistance * minDistance;
  for (let i = 0; i < corners.length; i++) {
    for (let j = i + 1; j < corners.length; j++) {
      const dx = corners[i].x - corners[j].x;
      const dy = corners[i].y - corners[j].y;
      if (dx * dx + dy * dy < minDistanceSq) return false;
    }
  }
  return true;
}

function isConvexOrderedQuad(corners: [Pt2D, Pt2D, Pt2D, Pt2D]) {
  const crosses = corners.map((corner, i) =>
    cross(corner, corners[(i + 1) % corners.length], corners[(i + 2) % corners.length]),
  );

  if (crosses.some((value) => Math.abs(value) <= CROSS_EPSILON)) return false;

  const hasPositive = crosses.some((value) => value > CROSS_EPSILON);
  const hasNegative = crosses.some((value) => value < -CROSS_EPSILON);

  return !hasPositive || !hasNegative;
}

function isValidPerspectiveQuad(corners: [Pt2D, Pt2D, Pt2D, Pt2D]) {
  return hasMinimumCornerSpacing(corners, MIN_CORNER_DISTANCE) && isConvexOrderedQuad(corners);
}

function getPerspectiveFrame(pa: PrintAreaData, stage: Konva.Stage | null): PerspectiveFrame {
  const node = stage?.findOne(`#${pa.id}`) as Konva.Rect | undefined;
  const frame = getPrintAreaLocalFrame(node ?? null, pa);
  return {
    node: node ?? null,
    w: frame.w,
    h: frame.h,
  };
}

function computeLocalCorners(pa: PrintAreaData, stage: Konva.Stage): PerspectiveCornerQuad {
  const frame = getPerspectiveFrame(pa, stage);
  return getPrintAreaLocalPerspectiveCorners(pa, {
    node: frame.node,
    liveCorners: useMockupEditorStore.getState().perspectiveLiveCorners,
    fallbackParams: getPerspectiveParams(pa, useMockupEditorStore.getState().perspectiveValues),
  });
}

export const PerspectiveHandleOverlay = forwardRef<PerspectiveHandleOverlayHandle, Props>(
  function PerspectiveHandleOverlay({ printArea: pa, stageRef }, ref) {
    const outlineRef = useRef<Konva.Line>(null);
    const corner0Ref = useRef<Konva.Circle>(null);
    const corner1Ref = useRef<Konva.Circle>(null);
    const corner2Ref = useRef<Konva.Circle>(null);
    const corner3Ref = useRef<Konva.Circle>(null);
    const cornerRefs = useMemo(() => [corner0Ref, corner1Ref, corner2Ref, corner3Ref], []);

    const dragRef = useRef<{
      cornerIdx: CornerIdx;
      startCorners: Pt2D[];
      currentCorners: Pt2D[];
      lastParams: PerspectiveParams;
      lastClampedLocal: Pt2D;
      inferRafId: number | null;
    } | null>(null);

    // Coalesce per-pointermove inferences into one rAF per frame. The drag
    // position returned by dragBoundFunc does not depend on the fitted params
    // (it is the clamped corner position), so the inference only warm-starts
    // the next fit and the drag-end refine — throttling it is safe.
    const scheduleCornerFit = useCallback(
      (d: NonNullable<(typeof dragRef)['current']>, frame: { w: number; h: number }) => {
        if (d.inferRafId != null) return;
        d.inferRafId = requestAnimationFrame(() => {
          d.inferRafId = null;
          const fitted = inferParamsFromCorners(
            d.currentCorners as [Pt2D, Pt2D, Pt2D, Pt2D],
            0,
            0,
            frame.w,
            frame.h,
            d.lastParams,
            {
              maxSteps: INFER_STEPS_DURING_DRAG,
              round: false,
              inferBounds: PERSPECTIVE_RELAXED_INFER_BOUNDS,
            },
          );
          d.lastParams = fitted;
        });
      },
      [],
    );

    useEffect(
      () => () => {
        if (dragRef.current?.inferRafId != null) cancelAnimationFrame(dragRef.current.inferRafId);
      },
      [],
    );

    const applyPositions = useCallback(
      (corners: PerspectiveCornerQuad) => {
        if (corners.length < 4) return;
        const rect = stageRef.current?.findOne(`#${pa.id}`) as Konva.Rect | null;
        const uiLayer = outlineRef.current?.getLayer();
        if (!rect || !uiLayer) return;
        const uiCorners = nodeLocalQuadToTargetLayerLocal(rect, corners, uiLayer);
        outlineRef.current?.points(uiCorners.flatMap((c) => [c.x, c.y]));
        cornerRefs.forEach((r, i) => {
          r.current?.position({ x: uiCorners[i].x, y: uiCorners[i].y });
        });
        outlineRef.current?.getLayer()?.batchDraw();
      },
      [cornerRefs, pa.id, stageRef],
    );

    const refreshLayout = useCallback(() => {
      if (dragRef.current) return;
      const stage = stageRef.current;
      if (!stage) return;
      applyPositions(computeLocalCorners(pa, stage));
    }, [pa, stageRef, applyPositions]);

    useImperativeHandle(ref, () => ({ refresh: refreshLayout }), [refreshLayout]);

    useLayoutEffect(() => {
      refreshLayout();
    }, [refreshLayout]);

    const setCanvasCursor = useCallback(
      (cursor: string) => {
        const el = stageRef.current?.content as HTMLDivElement | undefined;
        if (el) el.style.cursor = cursor;
      },
      [stageRef],
    );

    const clearCanvasCursor = useCallback(() => {
      if (dragRef.current) return;
      const el = stageRef.current?.content as HTMLDivElement | undefined;
      if (el) el.style.cursor = 'default';
    }, [stageRef]);

    const absToLocal = useCallback((abs: { x: number; y: number }): Pt2D => {
      const node = corner0Ref.current;
      if (!node) return abs;
      const layer = node.getLayer();
      if (!layer) return abs;
      const tr = layer.getAbsoluteTransform().copy().invert();
      const pt = tr.point(abs);
      return { x: pt.x, y: pt.y };
    }, []);

    const localToAbs = useCallback((local: Pt2D): Pt2D => {
      const node = corner0Ref.current;
      if (!node) return local;
      const layer = node.getLayer();
      if (!layer) return local;
      const tr = layer.getAbsoluteTransform();
      return tr.point(local);
    }, []);

    const quadWithDraggedCorner = useCallback(
      (
        d: NonNullable<(typeof dragRef)['current']>,
        idx: CornerIdx,
        pt: Pt2D,
      ): [Pt2D, Pt2D, Pt2D, Pt2D] =>
        d.startCorners.map((c, j) => (j === idx ? { ...pt } : { ...c })) as [
          Pt2D,
          Pt2D,
          Pt2D,
          Pt2D,
        ],
      [],
    );

    const clampLocalToFeasibleCorner = useCallback(
      (
        d: NonNullable<(typeof dragRef)['current']>,
        idx: CornerIdx,
        origin: Pt2D,
        target: Pt2D,
      ): Pt2D => {
        const targetQuad = quadWithDraggedCorner(d, idx, target);
        if (!isValidPerspectiveQuad(targetQuad)) {
          const originQuad = quadWithDraggedCorner(d, idx, origin);
          if (!isValidPerspectiveQuad(originQuad)) return origin;

          let lo = 0;
          let hi = 1;
          for (let k = 0; k < DRAG_FEASIBILITY_BINARY_ITERS; k++) {
            const mid = (lo + hi) / 2;
            const pt = {
              x: origin.x + mid * (target.x - origin.x),
              y: origin.y + mid * (target.y - origin.y),
            };
            if (isValidPerspectiveQuad(quadWithDraggedCorner(d, idx, pt))) lo = mid;
            else hi = mid;
          }
          return {
            x: origin.x + lo * (target.x - origin.x),
            y: origin.y + lo * (target.y - origin.y),
          };
        }

        return target;
      },
      [quadWithDraggedCorner],
    );

    const makeDragBoundFunc = useCallback(
      (idx: CornerIdx) => (absPos: { x: number; y: number }) => {
        const d = dragRef.current;
        if (!d || d.cornerIdx !== idx) return absPos;

        const frame = getPerspectiveFrame(pa, stageRef.current);
        const uiLocal = absToLocal(absPos);
        const uiLayer = corner0Ref.current?.getLayer();
        const rect = frame.node;
        if (!uiLayer || !rect) return absPos;
        const localRaw = layerLocalPointToNodeLocal(rect, uiLayer, uiLocal);
        const localPos = clampLocalToFeasibleCorner(d, idx, d.lastClampedLocal, localRaw);

        d.lastClampedLocal = { ...localPos };
        d.currentCorners = d.startCorners.map((c, j) => (j === idx ? { ...localPos } : { ...c }));

        scheduleCornerFit(d, { w: frame.w, h: frame.h });

        const uiPos = nodeLocalPointToTargetLayerLocal(rect, localPos, uiLayer);
        return localToAbs(uiPos);
      },
      [pa, absToLocal, localToAbs, clampLocalToFeasibleCorner, scheduleCornerFit, stageRef],
    );

    const makeCornerHandlers = useCallback(
      (idx: CornerIdx) => ({
        onMouseEnter: () => setCanvasCursor('crosshair'),
        onMouseLeave: clearCanvasCursor,

        onDragStart: () => {
          setCanvasCursor('crosshair');
          const stage = stageRef.current;
          if (!stage) return;
          const corners = computeLocalCorners(pa, stage);

          const pv = getPerspectiveParams(pa, useMockupEditorStore.getState().perspectiveValues);
          const frame = getPerspectiveFrame(pa, stage);
          const startTuple = corners as [Pt2D, Pt2D, Pt2D, Pt2D];
          const relaxedStart = inferParamsFromCorners(startTuple, 0, 0, frame.w, frame.h, pv, {
            maxSteps: INFER_STEPS_DRAG_SEED,
            round: false,
            inferBounds: PERSPECTIVE_RELAXED_INFER_BOUNDS,
          });
          dragRef.current = {
            cornerIdx: idx,
            startCorners: corners.map((c) => ({ ...c })),
            currentCorners: corners.map((c) => ({ ...c })),
            lastParams: relaxedStart,
            lastClampedLocal: { ...corners[idx] },
            inferRafId: null,
          };
        },

        onDragMove: () => {
          const d = dragRef.current;
          if (!d) return;
          applyPositions(d.currentCorners as PerspectiveCornerQuad);

          useMockupEditorStore
            .getState()
            .setPerspectiveLiveCorners([
              { ...d.currentCorners[0] },
              { ...d.currentCorners[1] },
              { ...d.currentCorners[2] },
              { ...d.currentCorners[3] },
            ] as PerspectiveCornerQuad);
        },

        onDragEnd: () => {
          const d = dragRef.current;
          if (d) {
            if (d.inferRafId != null) {
              cancelAnimationFrame(d.inferRafId);
              d.inferRafId = null;
            }
            const frame = getPerspectiveFrame(pa, stageRef.current);
            const finalLocalCornersRaw = d.currentCorners as [Pt2D, Pt2D, Pt2D, Pt2D];

            const xs = finalLocalCornersRaw.map((corner) => corner.x);
            const ys = finalLocalCornersRaw.map((corner) => corner.y);
            const minX = Math.min(...xs);
            const minY = Math.min(...ys);
            const maxX = Math.max(...xs);
            const maxY = Math.max(...ys);

            const normalizedWidth = Math.max(1, maxX - minX);
            const normalizedHeight = Math.max(1, maxY - minY);
            const normalizedCorners = finalLocalCornersRaw.map((corner) => ({
              x: corner.x - minX,
              y: corner.y - minY,
            })) as [Pt2D, Pt2D, Pt2D, Pt2D];

            const finalParams = inferParamsFromCorners(
              normalizedCorners,
              0,
              0,
              normalizedWidth,
              normalizedHeight,
              d.lastParams,
              { maxSteps: 200, round: true },
            );
            const base = projectCorners(finalParams, 0, 0, normalizedWidth, normalizedHeight);
            const cornerDelta = [
              { x: normalizedCorners[0].x - base[0].x, y: normalizedCorners[0].y - base[0].y },
              { x: normalizedCorners[1].x - base[1].x, y: normalizedCorners[1].y - base[1].y },
              { x: normalizedCorners[2].x - base[2].x, y: normalizedCorners[2].y - base[2].y },
              { x: normalizedCorners[3].x - base[3].x, y: normalizedCorners[3].y - base[3].y },
            ] as PerspectiveCornerQuad;

            const rect = frame.node;
            const uiLayer = outlineRef.current?.getLayer();
            if (!rect || !uiLayer) {
              dragRef.current = null;
              useMockupEditorStore.getState().setPerspectiveLiveCorners(null);
              clearCanvasCursor();
              refreshLayout();
              return;
            }
            const originInUi = nodeLocalPointToTargetLayerLocal(
              rect,
              { x: minX, y: minY },
              uiLayer,
            );
            const newOrigin = originInUi;

            useMockupEditorStore.getState().setPrintAreas((prev) =>
              prev.map((p) =>
                p.id !== pa.id
                  ? p
                  : {
                      ...p,
                      left: newOrigin.x,
                      top: newOrigin.y,
                      width: normalizedWidth,
                      height: normalizedHeight,
                      perspective: {
                        ...finalParams,
                        cornerDelta,
                      },
                    },
              ),
            );

            dragRef.current = null;
            useMockupEditorStore.setState({
              perspectiveValues: finalParams,
              perspectiveLiveCorners: null,
            });
            usePerspectiveSessionStore.getState().commitFromEditor(finalParams, {
              id: pa.id,
              left: newOrigin.x,
              top: newOrigin.y,
              width: normalizedWidth,
              height: normalizedHeight,
              perspective: {
                ...finalParams,
                cornerDelta,
              },
            });
          } else {
            dragRef.current = null;
          }
          clearCanvasCursor();
          refreshLayout();
        },
      }),
      [applyPositions, clearCanvasCursor, pa, refreshLayout, setCanvasCursor, stageRef],
    );

    const cornerHandlers = useMemo(
      () => ([0, 1, 2, 3] as CornerIdx[]).map((i) => makeCornerHandlers(i)),
      [makeCornerHandlers],
    );
    const dragBoundFuncs = useMemo(
      () => ([0, 1, 2, 3] as CornerIdx[]).map((i) => makeDragBoundFunc(i)),
      [makeDragBoundFunc],
    );

    return (
      <>
        <Line
          ref={outlineRef}
          points={OUTLINE_INITIAL_POINTS}
          closed
          listening={false}
          stroke={PA_HANDLE_BRAND}
          strokeWidth={PA_TRANSFORM_BORDER_WIDTH}
          strokeScaleEnabled={false}
          lineJoin='round'
          lineCap='round'
        />
        {cornerRefs.map((cRef, i) => (
          <Circle
            key={i}
            ref={cRef}
            x={0}
            y={0}
            radius={PA_CORNER_ANCHOR / 2}
            fill={PA_HANDLE_FILL}
            stroke={PA_HANDLE_BRAND}
            strokeWidth={PA_CORNER_STROKE_WIDTH}
            strokeScaleEnabled={false}
            hitStrokeWidth={14}
            draggable
            dragBoundFunc={dragBoundFuncs[i]}
            onMouseEnter={cornerHandlers[i].onMouseEnter}
            onMouseLeave={cornerHandlers[i].onMouseLeave}
            onDragStart={cornerHandlers[i].onDragStart}
            onDragMove={cornerHandlers[i].onDragMove}
            onDragEnd={cornerHandlers[i].onDragEnd}
          />
        ))}
      </>
    );
  },
);
