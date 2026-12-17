'use client';

import {
  forwardRef,
  useCallback,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
} from 'react';
import { Group, Line, Path, Rect } from 'react-konva';
import type Konva from 'konva';
import { SKEW_MAX, SKEW_MIN } from '@makeit-pod/core/mockup/model/defaults';
import { DEFAULT_MOCKUP_KEY } from '@/constants/editor.constants';
import { skewDegToKonva } from '@makeit-pod/core/shared/geometry/skew';
import { nodeLocalPointToLayerLocal } from '@/lib/editor/nodeLocalToLayerLocal';
import { getSkewSessionSnapshot } from '@/lib/editor/skewSessionSnapshot';
import {
  PA_EDGE_CORNER_RADIUS,
  PA_EDGE_PILL_H,
  PA_EDGE_PILL_W,
  PA_EDGE_STROKE_WIDTH,
  PA_HANDLE_BRAND,
  PA_HANDLE_FILL,
  PA_TRANSFORM_BORDER_WIDTH,
} from '@/lib/editor/printAreaHandleStyles';
import {
  useMockupEditorStore,
  useMockupWorkspaceStore,
  useSkewSessionStore,
  sanitizePrintAreaImageUrls,
} from '@/stores/mockup';
import type { PrintAreaData } from '@makeit-pod/core/mockup/model/mockup';

const SENS = 0.12;
const MOVE_GLYPH_W = 16;
const MOVE_GLYPH_H = 10;
const MOVE_GLYPH_PATH =
  'M2.82975 3.03805C2.99488 3.20077 2.99488 3.46459 2.82975 3.62731L1.8602 4.58268H13.9728L13.0033 3.62731C12.8381 3.46459 12.8381 3.20077 13.0033 3.03805C13.1684 2.87534 13.4361 2.87534 13.6013 3.03805L15.2927 4.70472C15.4578 4.86744 15.4578 5.13126 15.2927 5.29398L13.6013 6.96064C13.4361 7.12336 13.1684 7.12336 13.0033 6.96064C12.8381 6.79792 12.8381 6.53411 13.0033 6.37139L13.9728 5.41602H1.8602L2.82975 6.37139C2.99488 6.53411 2.99488 6.79792 2.82975 6.96064C2.66462 7.12336 2.39688 7.12336 2.23175 6.96064L0.540354 5.29398C0.375221 5.13126 0.375221 4.86744 0.540354 4.70472L2.23175 3.03805C2.39688 2.87534 2.66462 2.87534 2.82975 3.03805Z';
const EDGE_TAN_LEN = 80;

type AnchorKey = 'top' | 'bottom' | 'left' | 'right';

type Pt = { x: number; y: number };

export type SkewHandleOverlayHandle = {
  refresh: () => void;
};

interface Props {
  printArea: PrintAreaData;
  stageRef: React.RefObject<Konva.Stage | null>;
}

const clampSkew = (n: number) => Math.min(SKEW_MAX, Math.max(SKEW_MIN, Math.round(n)));

function keepLocalPointFixed(node: Konva.Rect, localPoint: Pt, fixedAbsPoint: Pt) {
  const parent = node.getParent();
  if (!parent) return;

  const currentAbsPoint = node.getAbsoluteTransform().point(localPoint);
  const parentAbsToLocal = parent.getAbsoluteTransform().copy().invert();
  const fixedParentPoint = parentAbsToLocal.point(fixedAbsPoint);
  const currentParentPoint = parentAbsToLocal.point(currentAbsPoint);

  node.x(node.x() + fixedParentPoint.x - currentParentPoint.x);
  node.y(node.y() + fixedParentPoint.y - currentParentPoint.y);
}

function getPointerInStartNodeLocal(
  stage: Konva.Stage,
  evt: MouseEvent | TouchEvent,
  transform: Konva.Transform,
) {
  stage.setPointersPositions(evt);
  const pointer = stage.getPointerPosition();
  return pointer ? transform.point(pointer) : null;
}

function computeSkewUi(node: Konva.Rect, uiLayer: Konva.Layer) {
  const w = node.width();
  const h = node.height();
  const toUi = (p: Pt) => nodeLocalPointToLayerLocal(node, p, uiLayer);
  const ang = (p0: Pt, p1: Pt) => (Math.atan2(p1.y - p0.y, p1.x - p0.x) * 180) / Math.PI;

  const t0 = toUi({ x: w / 2, y: 0 });
  const t1 = toUi({ x: w / 2 + EDGE_TAN_LEN, y: 0 });
  const b0 = toUi({ x: w / 2, y: h });
  const b1 = toUi({ x: w / 2 + EDGE_TAN_LEN, y: h });
  const l0 = toUi({ x: 0, y: h / 2 });
  const l1 = toUi({ x: 0, y: h / 2 + EDGE_TAN_LEN });
  const r0 = toUi({ x: w, y: h / 2 });
  const r1 = toUi({ x: w, y: h / 2 + EDGE_TAN_LEN });

  const tl = toUi({ x: 0, y: 0 });
  const trc = toUi({ x: w, y: 0 });
  const br = toUi({ x: w, y: h });
  const bl = toUi({ x: 0, y: h });

  return {
    pts: { top: t0, bottom: b0, left: l0, right: r0 } as Record<AnchorKey, Pt>,
    rotDeg: {
      top: ang(t0, t1),
      bottom: ang(b0, b1),
      left: ang(l0, l1),
      right: ang(r0, r1),
    } as Record<AnchorKey, number>,
    outlinePoints: [tl.x, tl.y, trc.x, trc.y, br.x, br.y, bl.x, bl.y],
  };
}

export const SkewHandleOverlay = forwardRef<SkewHandleOverlayHandle, Props>(
  function SkewHandleOverlay({ printArea: pa, stageRef }, ref) {
    const outlineRef = useRef<Konva.Line>(null);
    const topRef = useRef<Konva.Group>(null);
    const bottomRef = useRef<Konva.Group>(null);
    const leftRef = useRef<Konva.Group>(null);
    const rightRef = useRef<Konva.Group>(null);

    const applyFromNode = useCallback((node: Konva.Rect) => {
      const uiLayer = outlineRef.current?.getLayer();
      if (!uiLayer) return;
      const ui = computeSkewUi(node, uiLayer);
      outlineRef.current?.points(ui.outlinePoints);
      topRef.current?.setAttrs({ x: ui.pts.top.x, y: ui.pts.top.y, rotation: ui.rotDeg.top });
      bottomRef.current?.setAttrs({
        x: ui.pts.bottom.x,
        y: ui.pts.bottom.y,
        rotation: ui.rotDeg.bottom,
      });
      leftRef.current?.setAttrs({
        x: ui.pts.left.x,
        y: ui.pts.left.y,
        rotation: ui.rotDeg.left,
      });
      rightRef.current?.setAttrs({
        x: ui.pts.right.x,
        y: ui.pts.right.y,
        rotation: ui.rotDeg.right,
      });
      node.getLayer()?.batchDraw();
    }, []);

    const layoutSyncKey = useMemo(
      () =>
        [
          pa.id,
          pa.left,
          pa.top,
          pa.width,
          pa.height,
          pa.scaleX,
          pa.scaleY,
          pa.rotation,
          pa.skewX,
          pa.skewY,
          pa.skewPresetRotate ?? 0,
          pa.skewPresetScaleY ?? 1,
          pa.skewPresetIndex ?? '',
        ].join('|'),
      [
        pa.id,
        pa.left,
        pa.top,
        pa.width,
        pa.height,
        pa.scaleX,
        pa.scaleY,
        pa.rotation,
        pa.skewX,
        pa.skewY,
        pa.skewPresetRotate,
        pa.skewPresetScaleY,
        pa.skewPresetIndex,
      ],
    );

    const refreshLayout = useCallback(() => {
      void layoutSyncKey;
      const stage = stageRef.current;
      if (!stage) return;
      const node = stage.findOne(`#${pa.id}`) as Konva.Rect | undefined;
      if (!node) return;
      applyFromNode(node);
    }, [layoutSyncKey, pa.id, stageRef, applyFromNode]);

    useImperativeHandle(ref, () => ({ refresh: refreshLayout }), [refreshLayout]);

    useLayoutEffect(() => {
      refreshLayout();
    }, [refreshLayout]);

    const dragRef = useRef<{
      h: number;
      v: number;
      axis: 'skewX' | 'skewY';
      sideSign: 1 | -1;
      startAxisPos: number;
      fixedLocalPoint: Pt;
      fixedAbsPoint: Pt;
      startPointerToNodeLocal: Konva.Transform;
    } | null>(null);

    const setCanvasCursor = useCallback(
      (cursor: string) => {
        const content = stageRef.current?.content as HTMLDivElement | undefined;
        if (content) content.style.cursor = cursor;
      },
      [stageRef],
    );

    const clearCanvasCursor = useCallback(() => {
      if (dragRef.current) return;
      const content = stageRef.current?.content as HTMLDivElement | undefined;
      if (content) content.style.cursor = 'default';
    }, [stageRef]);

    const applySkewLive = useCallback(
      (horizontalSkew: number, verticalSkew: number, node?: Konva.Rect) => {
        const nextSkewState = {
          skewValues: { horizontalSkew, verticalSkew },
          skewSelectedPresetIndex: null,
        };

        if (!node) {
          useMockupEditorStore.setState(nextSkewState);
          return;
        }

        // Single atomic write (skew values + print area transform) so store
        // subscribers re-render once per drag tick instead of twice.
        useMockupEditorStore.setState((state) => {
          const activeId = useMockupWorkspaceStore.getState().activeMockupId ?? DEFAULT_MOCKUP_KEY;
          const nextPrintAreas = (state.allPrintAreas[activeId] ?? []).map((printArea) =>
            printArea.id === pa.id
              ? {
                  ...printArea,
                  left: node.x(),
                  top: node.y(),
                  skewX: horizontalSkew,
                  skewY: verticalSkew,
                  skewPresetRotate: 0,
                  skewPresetScaleY: 1,
                  skewPresetIndex: null,
                }
              : printArea,
          );
          return {
            ...nextSkewState,
            allPrintAreas: {
              ...state.allPrintAreas,
              [activeId]: nextPrintAreas.map(sanitizePrintAreaImageUrls),
            },
          };
        });
      },
      [pa.id],
    );

    const makeDragHandlers = useCallback(
      (axis: 'skewX' | 'skewY', sideSign: 1 | -1) => {
        const cursor = axis === 'skewX' ? 'ew-resize' : 'ns-resize';
        return {
          onMouseEnter: () => setCanvasCursor(cursor),
          onMouseLeave: clearCanvasCursor,
          onDragStart: (e: Konva.KonvaEventObject<DragEvent>) => {
            setCanvasCursor(cursor);
            const s = useMockupEditorStore.getState().skewValues;
            const stage = stageRef.current;
            const node = stage?.findOne(`#${pa.id}`) as Konva.Rect | undefined;
            if (!stage || !node) return;

            const startPointerToNodeLocal = node.getAbsoluteTransform().copy().invert();
            const localPointer = getPointerInStartNodeLocal(stage, e.evt, startPointerToNodeLocal);
            if (!localPointer) return;

            const fixedLocalPoint =
              axis === 'skewX'
                ? { x: node.width() / 2, y: sideSign === 1 ? 0 : node.height() }
                : { x: sideSign === 1 ? 0 : node.width(), y: node.height() / 2 };

            dragRef.current = {
              h: s.horizontalSkew,
              v: s.verticalSkew,
              axis,
              sideSign,
              startAxisPos: axis === 'skewX' ? localPointer.x : localPointer.y,
              fixedLocalPoint,
              fixedAbsPoint: node.getAbsoluteTransform().point(fixedLocalPoint),
              startPointerToNodeLocal,
            };
          },
          onDragMove: (e: Konva.KonvaEventObject<DragEvent>) => {
            const d = dragRef.current;
            if (!d) return;
            const stage = stageRef.current;
            if (!stage) return;
            const localPointer = getPointerInStartNodeLocal(
              stage,
              e.evt,
              d.startPointerToNodeLocal,
            );
            if (!localPointer) return;

            let newH = d.h;
            let newV = d.v;
            if (d.axis === 'skewX') {
              newH = clampSkew(d.h + (localPointer.x - d.startAxisPos) * d.sideSign * SENS);
            } else {
              newV = clampSkew(d.v + (localPointer.y - d.startAxisPos) * d.sideSign * SENS);
            }

            const node = stage?.findOne(`#${pa.id}`) as Konva.Rect | undefined;
            if (node) {
              node.skewX(skewDegToKonva(newH));
              node.skewY(skewDegToKonva(newV));
              keepLocalPointFixed(node, d.fixedLocalPoint, d.fixedAbsPoint);
              applyFromNode(node);
            }
            applySkewLive(newH, newV, node);
          },
          onDragEnd: () => {
            dragRef.current = null;
            setCanvasCursor(cursor);
            refreshLayout();
            useSkewSessionStore.getState().commitFromEditor(getSkewSessionSnapshot(pa.id));
          },
        };
      },
      [
        applyFromNode,
        applySkewLive,
        clearCanvasCursor,
        pa.id,
        refreshLayout,
        setCanvasCursor,
        stageRef,
      ],
    );

    const { top, bottom, left, right } = useMemo(
      () => ({
        top: makeDragHandlers('skewX', -1),
        bottom: makeDragHandlers('skewX', 1),
        left: makeDragHandlers('skewY', -1),
        right: makeDragHandlers('skewY', 1),
      }),
      [makeDragHandlers],
    );

    const pillProps = {
      width: PA_EDGE_PILL_W,
      height: PA_EDGE_PILL_H,
      offsetX: PA_EDGE_PILL_W / 2,
      offsetY: PA_EDGE_PILL_H / 2,
      cornerRadius: PA_EDGE_CORNER_RADIUS,
      fill: PA_HANDLE_FILL,
      stroke: PA_HANDLE_BRAND,
      strokeWidth: PA_EDGE_STROKE_WIDTH,
      strokeScaleEnabled: false,
      hitStrokeWidth: 14,
    };

    const pills = [
      { key: 'top', ref: topRef, handlers: top },
      { key: 'bottom', ref: bottomRef, handlers: bottom },
      { key: 'left', ref: leftRef, handlers: left },
      { key: 'right', ref: rightRef, handlers: right },
    ];

    return (
      <>
        <Line
          ref={outlineRef}
          points={[0, 0, 0, 0, 0, 0, 0, 0]}
          closed
          listening={false}
          stroke={PA_HANDLE_BRAND}
          strokeWidth={PA_TRANSFORM_BORDER_WIDTH}
          strokeScaleEnabled={false}
          lineJoin='round'
          lineCap='round'
        />
        {pills.map(({ key, ref: pillRef, handlers }) => (
          <Group
            key={key}
            ref={pillRef}
            x={0}
            y={0}
            rotation={0}
            draggable
            onMouseEnter={handlers.onMouseEnter}
            onMouseLeave={handlers.onMouseLeave}
            onDragStart={handlers.onDragStart}
            onDragMove={handlers.onDragMove}
            onDragEnd={handlers.onDragEnd}
          >
            <Rect {...pillProps} />
            <Path
              data={MOVE_GLYPH_PATH}
              offsetX={MOVE_GLYPH_W / 2}
              offsetY={MOVE_GLYPH_H / 2}
              fill={PA_HANDLE_BRAND}
              fillRule='evenodd'
              listening={false}
            />
          </Group>
        ))}
      </>
    );
  },
);
