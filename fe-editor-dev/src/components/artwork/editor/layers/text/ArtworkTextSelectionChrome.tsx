'use client';

import type Konva from 'konva';
import type React from 'react';
import { useEffect, useRef, useState } from 'react';
import { Circle, Group, Rect } from 'react-konva';
import {
  PA_CORNER_ANCHOR,
  PA_CORNER_STROKE_WIDTH,
  PA_HANDLE_BRAND,
  PA_HANDLE_FILL,
} from '@/lib/editor/printAreaHandleStyles';
import { getPrintAreaResizeCursor } from '@/lib/editor/printAreaTransformerCursors';
import { ARTWORK_CHROME_NODE_NAME } from '@/lib/artwork/objectThumbnail';
import { canvasGestureState } from '@/lib/artwork/canvasGestureState';
import { getLayerAspectLock } from '@/lib/artwork/layerAspectLock';
import { keepProportions } from '@makeit-pod/core/shared/geometry/keepProportions';
import ArtworkHoverBorder from '@/components/artwork/editor/chrome/ArtworkHoverBorder';
import RotateHandle from '@/components/artwork/editor/chrome/RotateHandle';
import {
  scaleHandleCanvas,
  handleCursorReset,
} from '@/components/artwork/editor/chrome/canvasUtils';

const TEXT_CORNER_HANDLE_RADIUS = PA_CORNER_ANCHOR / 2;
const MIN_FRAME_SIZE = 20;
const STORED_RATIO_TOLERANCE = 1;

type BoxSize = { width: number; height: number };

function lockedRatioBox(box: BoxSize, ratio: number | null): BoxSize {
  if (ratio === null) return box;
  const fitWidth = box.height * ratio;
  const fitHeight = box.width / ratio;
  const widthGap = Math.abs(fitWidth - box.width);
  const heightGap = Math.abs(fitHeight - box.height);
  if (Math.min(widthGap, heightGap) > STORED_RATIO_TOLERANCE) return box;
  return heightGap <= widthGap
    ? { width: box.width, height: fitHeight }
    : { width: fitWidth, height: box.height };
}

function lockedFloor(minimum: number, startSize: number): number {
  return Math.min(minimum, Math.max(startSize, 1));
}

export type ArtworkTextResizeAnchor =
  | 'top-left'
  | 'top-right'
  | 'bottom-left'
  | 'bottom-right'
  | 'top'
  | 'bottom'
  | 'left'
  | 'right';

type CornerAnchor = ArtworkTextResizeAnchor;

const FIXED_ANCHOR_SIGN: Record<ArtworkTextResizeAnchor, [number, number]> = {
  'top-left': [1, 1],
  'top-right': [-1, 1],
  'bottom-left': [1, -1],
  'bottom-right': [-1, -1],
  top: [0, 1],
  bottom: [0, -1],
  left: [1, 0],
  right: [-1, 0],
};

const ANCHOR_TO_PA_NAME: Record<ArtworkTextResizeAnchor, string> = {
  'top-left': 'top-left',
  'top-right': 'top-right',
  'bottom-left': 'bottom-left',
  'bottom-right': 'bottom-right',
  top: 'top-center',
  bottom: 'bottom-center',
  left: 'middle-left',
  right: 'middle-right',
};

type ArtworkTextSelectionChromeProps = {
  frameWidth: number;
  frameHeight: number;
  rotation: number;
  deltaRotation?: number;
  rotateIcon: HTMLImageElement | null;
  zoom?: number;
  stroke?: string;
  showCornerHandles?: boolean;
  showEdgeHandles?: boolean;
  showVerticalEdgeHandles?: boolean;
  showRotateHandle?: boolean;
  /** Screen pixels between the layer box and the drawn frame; resizing still sizes the box. */
  framePadding?: number;
  /** On-screen width of the frame line (default: the shared selection width). */
  frameLineWidth?: number;
  autoHeight?: boolean;
  lockAspectRatio?: boolean;
  contentInsetX?: number;
  contentInsetY?: number;
  minContentSize?: number;
  contentIsLayerSize?: boolean;
  /**
   * Owning layer id. When provided, the lock is read live from the UI-only
   * `layerAspectLock` module at drag start, so the chrome needs no render
   * subscription and toggling a lock re-renders nothing but the owning panel.
   */
  layerId?: string;
  onResize?: (
    width: number,
    height: number,
    dx: number,
    dy: number,
    anchor: ArtworkTextResizeAnchor,
  ) => void;
  onRotate?: (rotation: number) => void;
  onTransformStart?: () => void;
  onTransformEnd?: () => void;
  /**
   * The chrome unmounted mid-drag (deselected, edit mode…), so no drag end fires: the drag
   * ends here and keeps its edit, like `onTransformEnd` without selecting the layer again.
   */
  onTransformInterrupt?: () => void;
};

const EDGE_HANDLE_LONG = 32;
const EDGE_HANDLE_SHORT = 10;
const EDGE_HANDLE_STROKE_WIDTH = 1;
const EDGE_HANDLE_MIN_GAP = 6;
const MIN_SIDE_FOR_EDGE_HANDLE_SCREEN =
  EDGE_HANDLE_LONG + 2 * TEXT_CORNER_HANDLE_RADIUS + EDGE_HANDLE_MIN_GAP;

export default function ArtworkTextSelectionChrome({
  frameWidth,
  frameHeight,
  rotation,
  deltaRotation,
  rotateIcon,
  zoom = 1,
  stroke = PA_HANDLE_BRAND,
  showCornerHandles = true,
  showEdgeHandles = true,
  showVerticalEdgeHandles = true,
  showRotateHandle = true,
  framePadding = 0,
  frameLineWidth,
  autoHeight = false,
  lockAspectRatio = false,
  contentInsetX = 0,
  contentInsetY = 0,
  minContentSize = 0,
  contentIsLayerSize = false,
  layerId,
  onResize,
  onRotate,
  onTransformStart,
  onTransformEnd,
  onTransformInterrupt,
}: ArtworkTextSelectionChromeProps): React.ReactElement {
  const z = Math.max(zoom, 0.0001);
  const pad = framePadding / z;
  const left = -pad;
  const top = -pad;
  const right = frameWidth + pad;
  const bottom = frameHeight + pad;
  const cornerHandleRadius = scaleHandleCanvas(TEXT_CORNER_HANDLE_RADIUS, z);
  const cornerStrokeWidth = scaleHandleCanvas(PA_CORNER_STROKE_WIDTH, z);
  const edgeHandleLong = scaleHandleCanvas(EDGE_HANDLE_LONG, z);
  const edgeHandleShort = scaleHandleCanvas(EDGE_HANDLE_SHORT, z);
  const edgeHandleRadius = edgeHandleShort / 2;
  const edgeStrokeWidth = scaleHandleCanvas(EDGE_HANDLE_STROKE_WIDTH, z);
  const minSideForEdgeHandle = scaleHandleCanvas(MIN_SIDE_FOR_EDGE_HANDLE_SCREEN, z);
  const resizeRef = useRef<{
    anchor: CornerAnchor;
    startPointerX: number;
    startPointerY: number;
    startWidth: number;
    startHeight: number;
    aspectLocked: boolean;
    insetX: number;
    insetY: number;
    minWidth: number;
    minHeight: number;
    ratioOffsetX: number;
    ratioOffsetY: number;
    ratioAnchor: BoxSize | null;
  } | null>(null);
  const [draggingAnchor, setDraggingAnchor] = useState<ArtworkTextResizeAnchor | null>(null);

  const rotateRef = useRef<{
    centerX: number;
    centerY: number;
    startAngle: number;
    startRotation: number;
  } | null>(null);

  // Konva drops the drag of a destroyed handle without a dragend: end the gesture here.
  const onTransformInterruptRef = useRef(onTransformInterrupt);
  onTransformInterruptRef.current = onTransformInterrupt;
  useEffect(
    () => () => {
      if (!resizeRef.current && !rotateRef.current) return;
      canvasGestureState.active = false;
      onTransformInterruptRef.current?.();
    },
    [],
  );

  const handleCornerDragStart = (
    anchor: CornerAnchor,
    event: Konva.KonvaEventObject<DragEvent>,
  ) => {
    event.cancelBubble = true;
    const stage = event.target.getStage();
    const pointer = stage?.getPointerPosition();
    if (!pointer) return;

    onTransformStart?.();
    canvasGestureState.active = true;
    setDraggingAnchor(anchor);
    const storedRatio = layerId != null ? getLayerAspectLock(layerId) : null;
    const aspectLocked = !autoHeight && (lockAspectRatio || storedRatio !== null);
    const insetX = aspectLocked ? contentInsetX : 0;
    const insetY = aspectLocked ? contentInsetY : 0;
    const startContent = { width: frameWidth - insetX, height: frameHeight - insetY };
    const ratioAnchor = aspectLocked
      ? lockedRatioBox(startContent, !lockAspectRatio && contentIsLayerSize ? storedRatio : null)
      : null;
    resizeRef.current = {
      anchor,
      startPointerX: pointer.x,
      startPointerY: pointer.y,
      startWidth: frameWidth,
      startHeight: frameHeight,
      aspectLocked,
      insetX,
      insetY,
      minWidth: ratioAnchor
        ? lockedFloor(Math.max(1, minContentSize, MIN_FRAME_SIZE - insetX), ratioAnchor.width)
        : MIN_FRAME_SIZE,
      minHeight: ratioAnchor
        ? lockedFloor(Math.max(1, minContentSize, MIN_FRAME_SIZE - insetY), ratioAnchor.height)
        : MIN_FRAME_SIZE,
      ratioOffsetX: ratioAnchor ? ratioAnchor.width - startContent.width : 0,
      ratioOffsetY: ratioAnchor ? ratioAnchor.height - startContent.height : 0,
      ratioAnchor,
    };
  };

  const handleCornerDragMove = (event: Konva.KonvaEventObject<DragEvent>) => {
    event.cancelBubble = true;
    const start = resizeRef.current;
    if (!start || !onResize) return;

    const stage = event.target.getStage();
    const pointer = stage?.getPointerPosition();
    if (!pointer || !stage) return;

    // stage.getPointerPosition() returns Stage-pixel coordinates (canvas units × zoom).
    // Divide by the Stage scale to get canvas-unit deltas that match layer.width/height.
    const stageScale = stage.scaleX() || 1;
    const screenDx = (pointer.x - start.startPointerX) / stageScale;
    const screenDy = (pointer.y - start.startPointerY) / stageScale;

    // Un-rotate the screen delta by the layer's WORLD rotation (own + group ancestors) so the
    // size change matches the visually rotated handle direction.
    const worldTheta = ((deltaRotation ?? rotation) * Math.PI) / 180;
    const dcos = Math.cos(worldTheta);
    const dsin = Math.sin(worldTheta);
    const localDx = screenDx * dcos + screenDy * dsin;
    const localDy = -screenDx * dsin + screenDy * dcos;
    // The fixed-anchor offset is applied to the layer's position, which lives in the PARENT frame,
    // so it uses the layer's own (local) rotation only.
    const theta = (rotation * Math.PI) / 180;
    const cos = Math.cos(theta);
    const sin = Math.sin(theta);

    let newWidth = start.startWidth;
    let newHeight = start.startHeight;

    const clampAxis = (size: number) =>
      start.aspectLocked ? size : Math.max(MIN_FRAME_SIZE, size);

    switch (start.anchor) {
      case 'top-left':
        newWidth = clampAxis(start.startWidth - localDx);
        newHeight = clampAxis(start.startHeight - localDy);
        break;
      case 'top-right':
        newWidth = clampAxis(start.startWidth + localDx);
        newHeight = clampAxis(start.startHeight - localDy);
        break;
      case 'bottom-left':
        newWidth = clampAxis(start.startWidth - localDx);
        newHeight = clampAxis(start.startHeight + localDy);
        break;
      case 'bottom-right':
        newWidth = clampAxis(start.startWidth + localDx);
        newHeight = clampAxis(start.startHeight + localDy);
        break;
      case 'top':
        newHeight = clampAxis(start.startHeight - localDy);
        break;
      case 'bottom':
        newHeight = clampAxis(start.startHeight + localDy);
        break;
      case 'left':
        newWidth = clampAxis(start.startWidth - localDx);
        break;
      case 'right':
        newWidth = clampAxis(start.startWidth + localDx);
        break;
    }

    if (autoHeight) {
      newHeight = start.startHeight;
    } else if (start.aspectLocked || (event.evt as MouseEvent).shiftKey) {
      const contentWidth = Math.max(start.minWidth, newWidth - start.insetX + start.ratioOffsetX);
      const contentHeight = Math.max(
        start.minHeight,
        newHeight - start.insetY + start.ratioOffsetY,
      );
      if (!start.ratioAnchor) {
        start.ratioAnchor = { width: contentWidth, height: contentHeight };
      }
      const kept = keepProportions(
        start.ratioAnchor.width,
        start.ratioAnchor.height,
        contentWidth,
        contentHeight,
        start.anchor,
      );
      if (start.aspectLocked) {
        const fit = Math.max(1, start.minWidth / kept.width, start.minHeight / kept.height);
        newWidth = kept.width * fit + start.insetX;
        newHeight = kept.height * fit + start.insetY;
      } else {
        newWidth = Math.max(MIN_FRAME_SIZE, kept.width);
        newHeight = Math.max(MIN_FRAME_SIZE, kept.height);
      }
    } else {
      start.ratioAnchor = null;
    }

    const dW = start.startWidth - newWidth;
    const dH = start.startHeight - newHeight;
    const [gx, gy] = FIXED_ANCHOR_SIGN[start.anchor];
    const gvx = (gx * dW) / 2;
    const gvy = (gy * dH) / 2;
    const offsetX = gvx * cos - gvy * sin + dW / 2;
    const offsetY = gvx * sin + gvy * cos + dH / 2;

    onResize(newWidth, newHeight, offsetX, offsetY, start.anchor);
  };

  const handleCornerDragEnd = (event: Konva.KonvaEventObject<DragEvent>) => {
    event.cancelBubble = true;
    canvasGestureState.active = false;
    resizeRef.current = null;
    setDraggingAnchor(null);
    onTransformEnd?.();
  };

  function pinNode(this: Konva.Node) {
    return this.getAbsolutePosition();
  }

  const handleRotateDragStart = (event: Konva.KonvaEventObject<DragEvent>) => {
    event.cancelBubble = true;
    const stage = event.target.getStage();
    if (!stage) return;

    const pointer = stage.getPointerPosition();
    if (!pointer) return;

    const chromeGroup = event.target.getParent()?.getParent();
    if (!chromeGroup) return;

    const parentGroup = chromeGroup.getParent();
    if (!parentGroup) return;

    const absTransform = parentGroup.getAbsoluteTransform();
    const center = absTransform.point({
      x: frameWidth / 2,
      y: frameHeight / 2,
    });

    const startAngle = Math.atan2(pointer.y - center.y, pointer.x - center.x);

    onTransformStart?.();
    canvasGestureState.active = true;
    rotateRef.current = {
      centerX: center.x,
      centerY: center.y,
      startAngle,
      startRotation: rotation,
    };
  };

  const handleRotateDragMove = (event: Konva.KonvaEventObject<DragEvent>) => {
    event.cancelBubble = true;
    const start = rotateRef.current;
    if (!start || !onRotate) return;

    const stage = event.target.getStage();
    const pointer = stage?.getPointerPosition();
    if (!pointer) return;

    const currentAngle = Math.atan2(pointer.y - start.centerY, pointer.x - start.centerX);
    const deltaAngle = ((currentAngle - start.startAngle) * 180) / Math.PI;
    onRotate(start.startRotation + deltaAngle);
  };

  const handleRotateDragEnd = (event: Konva.KonvaEventObject<DragEvent>) => {
    event.cancelBubble = true;
    canvasGestureState.active = false;
    rotateRef.current = null;
    onTransformEnd?.();
  };

  const setCursor = (cursor: string, event: Konva.KonvaEventObject<MouseEvent>) => {
    const stage = event.target.getStage();
    if (stage) {
      const container = stage.container();
      container.style.cursor = cursor;
    }
  };

  const setResizeCursor = (
    anchor: ArtworkTextResizeAnchor,
    event: Konva.KonvaEventObject<MouseEvent>,
  ) => {
    setCursor(
      getPrintAreaResizeCursor(ANCHOR_TO_PA_NAME[anchor], deltaRotation ?? rotation),
      event,
    );
  };

  const draggingTopBottom = draggingAnchor === 'top' || draggingAnchor === 'bottom';
  const draggingLeftRight = draggingAnchor === 'left' || draggingAnchor === 'right';
  const showTopBottomEdges =
    showEdgeHandles &&
    showVerticalEdgeHandles &&
    (draggingTopBottom || frameWidth >= minSideForEdgeHandle);
  const showLeftRightEdges =
    showEdgeHandles && (draggingLeftRight || frameHeight >= minSideForEdgeHandle);

  return (
    <Group name={ARTWORK_CHROME_NODE_NAME}>
      <ArtworkHoverBorder
        x={left}
        y={top}
        frameWidth={right - left}
        frameHeight={bottom - top}
        stroke={stroke}
        lineWidth={frameLineWidth}
      />

      {showCornerHandles ? (
        <>
          <Circle
            x={left}
            y={top}
            radius={cornerHandleRadius}
            fill={PA_HANDLE_FILL}
            stroke={stroke}
            strokeWidth={cornerStrokeWidth}
            draggable
            dragBoundFunc={pinNode}
            onDragStart={(e) => handleCornerDragStart('top-left', e)}
            onDragMove={handleCornerDragMove}
            onDragEnd={handleCornerDragEnd}
            onMouseEnter={(e) => setResizeCursor('top-left', e)}
            onMouseLeave={handleCursorReset}
          />
          <Circle
            x={right}
            y={top}
            radius={cornerHandleRadius}
            fill={PA_HANDLE_FILL}
            stroke={stroke}
            strokeWidth={cornerStrokeWidth}
            draggable
            dragBoundFunc={pinNode}
            onDragStart={(e) => handleCornerDragStart('top-right', e)}
            onDragMove={handleCornerDragMove}
            onDragEnd={handleCornerDragEnd}
            onMouseEnter={(e) => setResizeCursor('top-right', e)}
            onMouseLeave={handleCursorReset}
          />
          <Circle
            x={left}
            y={bottom}
            radius={cornerHandleRadius}
            fill={PA_HANDLE_FILL}
            stroke={stroke}
            strokeWidth={cornerStrokeWidth}
            draggable
            dragBoundFunc={pinNode}
            onDragStart={(e) => handleCornerDragStart('bottom-left', e)}
            onDragMove={handleCornerDragMove}
            onDragEnd={handleCornerDragEnd}
            onMouseEnter={(e) => setResizeCursor('bottom-left', e)}
            onMouseLeave={handleCursorReset}
          />
          <Circle
            x={right}
            y={bottom}
            radius={cornerHandleRadius}
            fill={PA_HANDLE_FILL}
            stroke={stroke}
            strokeWidth={cornerStrokeWidth}
            draggable
            dragBoundFunc={pinNode}
            onDragStart={(e) => handleCornerDragStart('bottom-right', e)}
            onDragMove={handleCornerDragMove}
            onDragEnd={handleCornerDragEnd}
            onMouseEnter={(e) => setResizeCursor('bottom-right', e)}
            onMouseLeave={handleCursorReset}
          />
        </>
      ) : null}

      {showTopBottomEdges ? (
        <>
          <Rect
            x={frameWidth / 2 - edgeHandleLong / 2}
            y={top - edgeHandleShort / 2}
            width={edgeHandleLong}
            height={edgeHandleShort}
            cornerRadius={edgeHandleRadius}
            fill={PA_HANDLE_FILL}
            stroke={stroke}
            strokeWidth={edgeStrokeWidth}
            draggable
            dragBoundFunc={pinNode}
            onDragStart={(e) => handleCornerDragStart('top', e)}
            onDragMove={handleCornerDragMove}
            onDragEnd={handleCornerDragEnd}
            onMouseEnter={(e) => setResizeCursor('top', e)}
            onMouseLeave={handleCursorReset}
          />
          <Rect
            x={frameWidth / 2 - edgeHandleLong / 2}
            y={bottom - edgeHandleShort / 2}
            width={edgeHandleLong}
            height={edgeHandleShort}
            cornerRadius={edgeHandleRadius}
            fill={PA_HANDLE_FILL}
            stroke={stroke}
            strokeWidth={edgeStrokeWidth}
            draggable
            dragBoundFunc={pinNode}
            onDragStart={(e) => handleCornerDragStart('bottom', e)}
            onDragMove={handleCornerDragMove}
            onDragEnd={handleCornerDragEnd}
            onMouseEnter={(e) => setResizeCursor('bottom', e)}
            onMouseLeave={handleCursorReset}
          />
        </>
      ) : null}

      {showLeftRightEdges ? (
        <>
          <Rect
            x={left - edgeHandleShort / 2}
            y={frameHeight / 2 - edgeHandleLong / 2}
            width={edgeHandleShort}
            height={edgeHandleLong}
            cornerRadius={edgeHandleRadius}
            fill={PA_HANDLE_FILL}
            stroke={stroke}
            strokeWidth={edgeStrokeWidth}
            draggable
            dragBoundFunc={pinNode}
            onDragStart={(e) => handleCornerDragStart('left', e)}
            onDragMove={handleCornerDragMove}
            onDragEnd={handleCornerDragEnd}
            onMouseEnter={(e) => setResizeCursor('left', e)}
            onMouseLeave={handleCursorReset}
          />
          <Rect
            x={right - edgeHandleShort / 2}
            y={frameHeight / 2 - edgeHandleLong / 2}
            width={edgeHandleShort}
            height={edgeHandleLong}
            cornerRadius={edgeHandleRadius}
            fill={PA_HANDLE_FILL}
            stroke={stroke}
            strokeWidth={edgeStrokeWidth}
            draggable
            dragBoundFunc={pinNode}
            onDragStart={(e) => handleCornerDragStart('right', e)}
            onDragMove={handleCornerDragMove}
            onDragEnd={handleCornerDragEnd}
            onMouseEnter={(e) => setResizeCursor('right', e)}
            onMouseLeave={handleCursorReset}
          />
        </>
      ) : null}

      {showRotateHandle ? (
        <RotateHandle
          centerX={frameWidth / 2}
          frameBottom={bottom}
          rotateIcon={rotateIcon}
          zoom={zoom}
          onDragStart={handleRotateDragStart}
          onDragMove={handleRotateDragMove}
          onDragEnd={handleRotateDragEnd}
        />
      ) : null}
    </Group>
  );
}
