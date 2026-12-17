'use client';

import Konva from 'konva';
import type React from 'react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Circle, Ellipse, Group, Line, Rect, Text } from 'react-konva';
import type { ArtworkTextCircleWarpPayload } from '@makeit-pod/core/artwork/layers/text/warp/engine/types';
import CircleRadiusHandles from '@/components/artwork/editor/layers/specialText/CircleRadiusHandles';
import ArtworkCircleWarpSelectionFrame from '@/components/artwork/editor/layers/specialText/ArtworkCircleWarpSelectionFrame';
import {
  handleCursor,
  handleCursorReset,
  pinNode,
} from '@/components/artwork/editor/chrome/canvasUtils';
import { PA_HANDLE_BRAND, PA_HANDLE_FILL } from '@/lib/editor/printAreaHandleStyles';
import { circleDragState } from '@/lib/artwork/warpText/circle/circleDragState';
import { useCircleEditTransform } from '@/lib/artwork/warpText/circle/circleEditTransform';
import { commitTextDragPreview, setTextDragPreview } from '@/lib/artwork/warpText/textDragPreview';

const GUIDE_STROKE_WIDTH = 1.2;
const GUIDE_DASH = 4;
const ANCHOR_RADIUS = 3.5;
const TYPING_ANCHOR_RADIUS = 6;
const TYPING_ANCHOR_STROKE_WIDTH = 2;
const HIGHLIGHT_OPACITY = 0.22;
const EMPTY_CARET_LENGTH = 1.5;
const TOP_BASELINE_SHIFT = 0.36;
const ARC_BORDER_SAMPLES = 32;
const SIZE_LABEL_GAP = 8;
const SIZE_LABEL_FONT_SIZE = 12;
const SIZE_LABEL_LINE_HEIGHT = 1.25;
const SIZE_LABEL_PADDING_X = 6;
const SIZE_LABEL_PADDING_Y = 3;
const SIZE_LABEL_RADIUS = 3;

type CircleWarpEditOverlayProps = {
  layoutId: string;
  layerId: string;
  payload: ArtworkTextCircleWarpPayload;
  frameWidth: number;
  frameHeight: number;
  textArcSpan: number;
  arcMidOffset: number;
  isSelected: boolean;
  isEditing: boolean;
  hasTextSelection: boolean;
  padLeft: number;
  padRight: number;
  padTop: number;
  padBottom: number;
  rotation: number;
  rotateIcon: HTMLImageElement | null;
  fontSize: number;
  zoom?: number;
};

type Guide = {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  anchorX: number;
  anchorY: number;
  arcBorderPoints: number[];
};

function computeGuide(
  frameWidth: number,
  frameHeight: number,
  payload: ArtworkTextCircleWarpPayload,
  textArcSpan: number,
  arcMidOffset: number,
  fontSize: number,
): Guide {
  const cx = frameWidth / 2;
  const cy = frameHeight / 2;
  const { radius, radiusY, rotationAngle, verticalAlign } = payload;
  const rx = Math.max(1, radius);
  const ry = Math.max(1, radiusY ?? radius);
  const arcCenter = rotationAngle + arcMidOffset;
  const halfSpan = Math.min(Math.PI - 0.05, textArcSpan / 2);

  const radialShift =
    verticalAlign === 'top'
      ? fontSize * TOP_BASELINE_SHIFT
      : verticalAlign === 'bottom'
        ? -fontSize / 2
        : 0;
  const outerRX = rx + fontSize / 2 + radialShift;
  const outerRY = ry + fontSize / 2 + radialShift;
  const innerRX = Math.max(0, rx - fontSize / 2 + radialShift);
  const innerRY = Math.max(0, ry - fontSize / 2 + radialShift);
  const start = arcCenter - halfSpan;
  const end = arcCenter + halfSpan;

  const arcBorderPoints: number[] = [];
  if (textArcSpan > 0) {
    for (let i = 0; i <= ARC_BORDER_SAMPLES; i++) {
      const t = start + (i / ARC_BORDER_SAMPLES) * (end - start);
      arcBorderPoints.push(cx + Math.cos(t) * outerRX, cy + Math.sin(t) * outerRY);
    }
    for (let i = ARC_BORDER_SAMPLES; i >= 0; i--) {
      const t = start + (i / ARC_BORDER_SAMPLES) * (end - start);
      arcBorderPoints.push(cx + Math.cos(t) * innerRX, cy + Math.sin(t) * innerRY);
    }
  }

  return {
    cx,
    cy,
    rx,
    ry,
    anchorX: cx + Math.cos(arcCenter) * rx,
    anchorY: cy + Math.sin(arcCenter) * ry,
    arcBorderPoints,
  };
}

function getLocalPoint(e: Konva.KonvaEventObject<DragEvent>): { x: number; y: number } | null {
  const pointer = e.target.getStage()?.getPointerPosition();
  const parent = e.target.getParent();
  if (!pointer || !parent) return null;
  const transform = parent.getAbsoluteTransform().copy();
  transform.invert();
  return transform.point(pointer);
}

function GuideCircle({ guide, dashed, zoom }: { guide: Guide; dashed: boolean; zoom: number }) {
  return (
    <Ellipse
      x={guide.cx}
      y={guide.cy}
      radiusX={guide.rx}
      radiusY={guide.ry}
      stroke={PA_HANDLE_BRAND}
      strokeWidth={GUIDE_STROKE_WIDTH / zoom}
      dash={dashed ? [GUIDE_DASH / zoom, GUIDE_DASH / zoom] : undefined}
      listening={false}
    />
  );
}

function EmptyCaret({ guide, fontSize, zoom }: { guide: Guide; fontSize: number; zoom: number }) {
  const angle = Math.atan2(guide.anchorY - guide.cy, guide.anchorX - guide.cx);
  const half = (fontSize * EMPTY_CARET_LENGTH) / 2;
  const dx = Math.cos(angle) * half;
  const dy = Math.sin(angle) * half;
  return (
    <Line
      points={[guide.anchorX - dx, guide.anchorY - dy, guide.anchorX + dx, guide.anchorY + dy]}
      stroke={PA_HANDLE_BRAND}
      strokeWidth={1 / zoom}
      listening={false}
    />
  );
}

function SizeLabel({ guide, zoom }: { guide: Guide; zoom: number }) {
  const text = `${Math.round(guide.rx * 2)} × ${Math.round(guide.ry * 2)}`;
  const textWidth = useMemo(
    () => new Konva.Text({ text, fontFamily: 'Inter', fontSize: SIZE_LABEL_FONT_SIZE }).width(),
    [text],
  );
  const width = (textWidth + 2 * SIZE_LABEL_PADDING_X) / zoom;
  const height = (SIZE_LABEL_FONT_SIZE * SIZE_LABEL_LINE_HEIGHT + 2 * SIZE_LABEL_PADDING_Y) / zoom;
  return (
    <Group
      x={guide.cx - width / 2}
      y={guide.cy + guide.ry + SIZE_LABEL_GAP / zoom}
      listening={false}
    >
      <Rect
        width={width}
        height={height}
        fill={PA_HANDLE_BRAND}
        cornerRadius={SIZE_LABEL_RADIUS / zoom}
      />
      <Text
        text={text}
        width={width}
        height={height}
        align='center'
        verticalAlign='middle'
        fontFamily='Inter'
        fontSize={SIZE_LABEL_FONT_SIZE / zoom}
        fill={PA_HANDLE_FILL}
      />
    </Group>
  );
}

export default function CircleWarpEditOverlay({
  layoutId,
  layerId,
  payload,
  frameWidth,
  frameHeight,
  textArcSpan,
  arcMidOffset,
  isSelected,
  isEditing,
  hasTextSelection,
  padLeft,
  padRight,
  padTop,
  padBottom,
  rotation,
  rotateIcon,
  fontSize,
  zoom,
}: CircleWarpEditOverlayProps): React.ReactElement {
  const z = Math.max(zoom ?? 1, 0.0001);
  const [isHovered, setIsHovered] = useState(false);
  const dragRef = useRef<{ accPointer: number; prevPointer: number } | null>(null);
  const idsRef = useRef({ layoutId, layerId });
  idsRef.current = { layoutId, layerId };
  useEffect(
    () => () => {
      if (!dragRef.current) return;
      circleDragState.active = false;
      commitTextDragPreview(idsRef.current.layoutId, idsRef.current.layerId);
    },
    [],
  );

  const guide = computeGuide(frameWidth, frameHeight, payload, textArcSpan, arcMidOffset, fontSize);

  const onAnchorDragStart = (e: Konva.KonvaEventObject<DragEvent>) => {
    e.cancelBubble = true;
    dragRef.current = null;
    circleDragState.active = true;
  };

  const onAnchorDragMove = (e: Konva.KonvaEventObject<DragEvent>) => {
    e.cancelBubble = true;
    const local = getLocalPoint(e);
    if (!local) return;
    const pointer = Math.atan2(local.y - guide.cy, local.x - guide.cx);
    if (!dragRef.current) {
      dragRef.current = { accPointer: payload.rotationAngle + arcMidOffset, prevPointer: pointer };
    }
    const drag = dragRef.current;
    const step = Math.atan2(
      Math.sin(pointer - drag.prevPointer),
      Math.cos(pointer - drag.prevPointer),
    );
    drag.accPointer += step;
    drag.prevPointer = pointer;
    setTextDragPreview(layerId, {
      warp: {
        type: 'circle',
        payload: { ...payload, rotationAngle: drag.accPointer - arcMidOffset },
      },
    });
  };

  const onAnchorDragEnd = (e: Konva.KonvaEventObject<DragEvent>) => {
    e.cancelBubble = true;
    dragRef.current = null;
    circleDragState.active = false;
    circleDragState.justDragged = true;
    commitTextDragPreview(layoutId, layerId);
  };

  const showSelection = isSelected && !isEditing;
  const isEditingTransform = useCircleEditTransform((s) => s.layerId === layerId);
  useEffect(() => {
    if (!isEditingTransform) return;
    if (!showSelection) {
      useCircleEditTransform.getState().exit();
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopImmediatePropagation();
      useCircleEditTransform.getState().exit();
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [isEditingTransform, showSelection]);
  const isTyping = isEditing && !hasTextSelection && textArcSpan > 0;
  const anchor = (
    <Circle
      x={guide.anchorX}
      y={guide.anchorY}
      radius={(isTyping ? TYPING_ANCHOR_RADIUS : ANCHOR_RADIUS) / z}
      fill={PA_HANDLE_FILL}
      stroke={PA_HANDLE_BRAND}
      strokeWidth={(isTyping ? TYPING_ANCHOR_STROKE_WIDTH : GUIDE_STROKE_WIDTH) / z}
      hitStrokeWidth={8 / z}
      {...(showSelection
        ? {
            draggable: true,
            dragBoundFunc: pinNode,
            onMouseEnter: handleCursor('grab'),
            onMouseLeave: handleCursorReset,
            onDragStart: onAnchorDragStart,
            onDragMove: onAnchorDragMove,
            onDragEnd: onAnchorDragEnd,
          }
        : { listening: false })}
    />
  );

  return (
    <Group>
      <Rect
        width={frameWidth}
        height={frameHeight}
        fill='rgba(0,0,0,0)'
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      />
      {!isSelected && !isEditing && isHovered ? (
        guide.arcBorderPoints.length >= 6 ? (
          <Line
            points={guide.arcBorderPoints}
            closed
            stroke={PA_HANDLE_BRAND}
            strokeWidth={GUIDE_STROKE_WIDTH / z}
            listening={false}
          />
        ) : (
          <GuideCircle guide={guide} dashed={false} zoom={z} />
        )
      ) : null}
      {isEditing ? (
        <>
          <GuideCircle guide={guide} dashed zoom={z} />
          {guide.arcBorderPoints.length >= 6 ? (
            <Line
              points={guide.arcBorderPoints}
              closed
              stroke={PA_HANDLE_BRAND}
              strokeWidth={GUIDE_STROKE_WIDTH / z}
              listening={false}
            />
          ) : null}
          {hasTextSelection && guide.arcBorderPoints.length >= 6 ? (
            <Line
              points={guide.arcBorderPoints}
              closed
              fill={PA_HANDLE_BRAND}
              opacity={HIGHLIGHT_OPACITY}
              listening={false}
            />
          ) : null}
          {textArcSpan === 0 ? <EmptyCaret guide={guide} fontSize={fontSize} zoom={z} /> : null}
          {anchor}
        </>
      ) : null}
      {showSelection && isEditingTransform ? (
        <>
          <GuideCircle guide={guide} dashed={false} zoom={z} />
          <CircleRadiusHandles
            layoutId={layoutId}
            layerId={layerId}
            payload={payload}
            cx={guide.cx}
            cy={guide.cy}
            rx={guide.rx}
            ry={guide.ry}
            zoom={z}
          />
        </>
      ) : null}
      {showSelection && !isEditingTransform ? (
        <>
          <ArtworkCircleWarpSelectionFrame
            layoutId={layoutId}
            layerId={layerId}
            frameWidth={frameWidth}
            frameHeight={frameHeight}
            padLeft={padLeft}
            padRight={padRight}
            padTop={padTop}
            padBottom={padBottom}
            rotation={rotation}
            rotateIcon={rotateIcon}
            zoom={z}
          />
          <GuideCircle guide={guide} dashed={false} zoom={z} />
          {anchor}
          <SizeLabel guide={guide} zoom={z} />
        </>
      ) : null}
    </Group>
  );
}
