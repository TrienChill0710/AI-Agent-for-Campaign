'use client';

import type Konva from 'konva';
import type React from 'react';
import { useCallback, useEffect, useRef } from 'react';
import { Circle, Group } from 'react-konva';
import {
  PA_CORNER_ANCHOR,
  PA_CORNER_STROKE_WIDTH,
  PA_HANDLE_BRAND,
  PA_HANDLE_FILL,
} from '@/lib/editor/printAreaHandleStyles';
import { getPrintAreaResizeCursor } from '@/lib/editor/printAreaTransformerCursors';
import {
  type ArtworkTextLayer,
  isArtworkTextLayer,
} from '@makeit-pod/core/artwork/layers/text/schema';
import type { SelectableArtworkLayer } from '@makeit-pod/core/artwork/layers/types';
import { isSelectableArtworkLayer } from '@/lib/artwork/layerSet';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import { circleDragState } from '@/lib/artwork/warpText/circle/circleDragState';
import { commitTextDragPreview, setTextDragPreview } from '@/lib/artwork/warpText/textDragPreview';
import type { ArtworkTextCircleWarpPayload } from '@makeit-pod/core/artwork/layers/text/warp/engine/types';
import { getCircleWarpFontSize } from '@makeit-pod/core/artwork/layers/text/warp/engine/circle/circleResize';
import ArtworkHoverBorder from '@/components/artwork/editor/chrome/ArtworkHoverBorder';
import RotateHandle from '@/components/artwork/editor/chrome/RotateHandle';
import {
  handleCursor,
  handleCursorReset,
  pinNode,
  scaleHandleCanvas,
} from '@/components/artwork/editor/chrome/canvasUtils';

const CORNER_HANDLE_RADIUS = PA_CORNER_ANCHOR / 2;

const MIN_RADIUS = 16;

type ResizeAnchor =
  | 'top-left'
  | 'top-right'
  | 'bottom-left'
  | 'bottom-right'
  | 'top'
  | 'bottom'
  | 'left'
  | 'right';

/**
 * The circle text layer as the store has it. Top-level only: the drag math works in board
 * space and does not account for a parent group's transform.
 */
function findCircleTextLayer(layoutId: string, layerId: string) {
  const item = useArtworkEditorStore.getState().layoutItems.find((it) => it.id === layoutId);
  const layer = item?.layers?.find((l) => isSelectableArtworkLayer(l) && l.id === layerId);
  return layer && isSelectableArtworkLayer(layer) && isCircleTextLayer(layer) ? layer : null;
}

function isCircleTextLayer(
  layer: SelectableArtworkLayer,
): layer is ArtworkTextLayer & { warp: { type: 'circle'; payload: ArtworkTextCircleWarpPayload } } {
  return isArtworkTextLayer(layer) && layer.warp.type === 'circle';
}

type ResizeSnapshot = {
  anchor: ResizeAnchor;
  startPointerX: number;
  startPointerY: number;
  startFrameWidth: number;
  startFrameHeight: number;
  startRadius: number;
  startRadiusY: number;
  startFontSize: number;
  /** The warp payload at grab time: the drag rescales its radii. */
  startPayload: ArtworkTextCircleWarpPayload;
  // Padding frozen at grab time. Circle padding scales with font.size (verticalAlign
  // 'top') and the resize bumps font.size every frame, so subtracting the LIVE padding
  // from the FROZEN startFrameWidth drifted the content size and teleported the frame.
  startPadLeft: number;
  startPadRight: number;
  startPadTop: number;
  startPadBottom: number;
  // Layer rotation frozen at grab time. The selection frame is drawn inside the
  // rotated parent Group, so the pointer delta arrives in screen space while the
  // content size grows along the frame's LOCAL axes. Un-rotate the delta by this
  // angle so the dragged corner tracks the cursor when the oval (or a flipped
  // oval) is rotated — matches ArtworkTextSelectionChrome's corner drag.
  startRotation: number;
  // Opposite (fixed) corner of the CONTENT box, expressed in BOARD space at grab
  // time. Resizing grows the box from the dragged corner, so the opposite corner
  // must stay put in board space — not just in the local frame, which would let a
  // rotated oval drift because the local corner and the board corner diverge under
  // rotation. We pin this point and recompute xCoordinate/yCoordinate so it holds.
  fixedCornerBoardX: number;
  fixedCornerBoardY: number;
};

type ResizeGeometry = {
  contentWidth: number;
  contentHeight: number;
};

type Props = {
  layoutId: string;
  layerId: string;
  frameWidth: number;
  frameHeight: number;
  padLeft: number;
  padRight: number;
  padTop: number;
  padBottom: number;
  rotation: number;
  rotateIcon: HTMLImageElement | null;
  zoom?: number;
};

function isCornerResize(anchor: ResizeAnchor): boolean {
  return (
    anchor === 'top-left' ||
    anchor === 'top-right' ||
    anchor === 'bottom-left' ||
    anchor === 'bottom-right'
  );
}

// Proportional scale for a corner drag, derived from the CONTENT size, not the
// radius, so the dragged corner tracks the cursor 1:1. Each axis grows by the
// (un-zoomed, un-rotated) pointer delta; we keep the oval's aspect ratio by
// following whichever axis the cursor pushed proportionally further. (Scaling off
// the radius instead grew the diameter by 2*dx — the frame ran at twice the
// cursor speed.)
function getCornerScale(
  start: ResizeSnapshot,
  localDx: number,
  localDy: number,
  startCW: number,
  startCH: number,
): number {
  const wantWidth =
    start.anchor === 'top-left' || start.anchor === 'bottom-left' ? -localDx : localDx;
  const wantHeight =
    start.anchor === 'top-left' || start.anchor === 'top-right' ? -localDy : localDy;
  const scaleX = (startCW + wantWidth) / Math.max(startCW, 1);
  const scaleY = (startCH + wantHeight) / Math.max(startCH, 1);
  return Math.abs(scaleX - 1) >= Math.abs(scaleY - 1) ? scaleX : scaleY;
}

function computeResizeGeometry(
  start: ResizeSnapshot,
  localDx: number,
  localDy: number,
): ResizeGeometry {
  // Use the padding frozen at grab time (not the live padding), so it matches the
  // frozen startFrameWidth/Height and the content size stays stable as the resize
  // changes font.size (which changes the live circle padding) — see ResizeSnapshot.
  const startCW = start.startFrameWidth - start.startPadLeft - start.startPadRight;
  const startCH = start.startFrameHeight - start.startPadTop - start.startPadBottom;

  if (isCornerResize(start.anchor)) {
    // Scale both content dimensions by one factor to keep the oval's aspect ratio.
    const scale = getCornerScale(start, localDx, localDy, startCW, startCH);
    const contentWidth = Math.max(MIN_RADIUS * 2, startCW * scale);
    const contentHeight = Math.max(MIN_RADIUS * 2, startCH * scale);
    return { contentWidth, contentHeight };
  }

  throw new Error(`Unsupported resize anchor: ${start.anchor}`);
}

// Sign of the FIXED (opposite) corner in the content box (origin at the oval
// center, +x right, +y down). top-left's opposite is bottom-right (+,+),
// top-right's opposite is bottom-left (-,+), etc. Used to pin that corner in
// board space across the resize so only the dragged corner moves.
function fixedCornerSign(anchor: ResizeAnchor): [number, number] {
  switch (anchor) {
    case 'top-left':
      return [1, 1];
    case 'top-right':
      return [-1, 1];
    case 'bottom-left':
      return [1, -1];
    case 'bottom-right':
      return [-1, -1];
    default:
      return [0, 0];
  }
}

// Font tracks the oval's geometric-mean radius √(rx·ry) so a given frame size
// (rx, ry) always maps to the same font no matter how it was reached — the corner
// drag scales it by `s`. Shared with the Transform panel inputs via
// getCircleWarpFontSize.
function getNextFontSize(start: ResizeSnapshot, nextRadiusX: number, nextRadiusY: number): number {
  return getCircleWarpFontSize(
    start.startFontSize,
    start.startRadius,
    start.startRadiusY,
    nextRadiusX,
    nextRadiusY,
  );
}

export default function ArtworkCircleWarpSelectionFrame({
  layoutId,
  layerId,
  frameWidth,
  frameHeight,
  padLeft,
  padRight,
  padTop,
  padBottom,
  rotation,
  rotateIcon,
  zoom = 1,
}: Props): React.ReactElement {
  const resizeRef = useRef<ResizeSnapshot | null>(null);

  const rotateRef = useRef<{
    centerX: number;
    centerY: number;
    startAngle: number;
    startRotation: number;
    /** The content size, unchanged by the rotation the drag previews. */
    width: number;
    height: number;
  } | null>(null);

  const paddingRef = useRef({ padLeft, padRight, padTop, padBottom });
  paddingRef.current = { padLeft, padRight, padTop, padBottom };
  const frameDimsRef = useRef({ frameWidth, frameHeight });
  frameDimsRef.current = { frameWidth, frameHeight };
  const rotationRef = useRef(rotation);
  rotationRef.current = rotation;

  const startResize = useCallback(
    (anchor: ResizeAnchor, event: Konva.KonvaEventObject<DragEvent>) => {
      event.cancelBubble = true;
      const stage = event.target.getStage();
      const pointer = stage?.getPointerPosition();
      if (!pointer) return;
      const layer = findCircleTextLayer(layoutId, layerId);
      if (!layer) return;

      // Derive the start radius from the FRAME dimensions (not the warp payload),
      // so the font-size computation stays perfectly in sync with the content
      // dimensions — no drift from independently-rounded payload vs frame widths.
      const startCW =
        frameDimsRef.current.frameWidth - paddingRef.current.padLeft - paddingRef.current.padRight;
      const startCH =
        frameDimsRef.current.frameHeight - paddingRef.current.padTop - paddingRef.current.padBottom;
      const startRX = startCW / 2;
      const startRY = startCH / 2;
      // The content box's top-left sits at (xCoordinate, yCoordinate) in board space,
      // so its CENTER is (xCoord + rx, yCoord + ry). The fixed corner is the oval
      // corner OPPOSITE the dragged one; we pin it in BOARD space at grab time, then
      // in moveResize we re-derive x/y so this point never moves — only the dragged
      // corner does. This is what makes a rotated oval resize in place instead of
      // sliding (the old local-frame offset only held the corner still when rotation
      // was 0; under rotation the local and board corners diverge).
      const centerX = layer.xCoordinate + startRX;
      const centerY = layer.yCoordinate + startRY;
      const [signX, signY] = fixedCornerSign(anchor);
      const theta = (rotationRef.current * Math.PI) / 180;
      const cos = Math.cos(theta);
      const sin = Math.sin(theta);
      const localFX = signX * startRX;
      const localFY = signY * startRY;
      const fixedCornerBoardX = centerX + localFX * cos - localFY * sin;
      const fixedCornerBoardY = centerY + localFX * sin + localFY * cos;
      resizeRef.current = {
        anchor,
        startPointerX: pointer.x,
        startPointerY: pointer.y,
        startFrameWidth: frameDimsRef.current.frameWidth,
        startFrameHeight: frameDimsRef.current.frameHeight,
        startRadius: startRX,
        startRadiusY: startRY,
        startFontSize: layer.font.size,
        startPayload: layer.warp.payload,
        startPadLeft: paddingRef.current.padLeft,
        startPadRight: paddingRef.current.padRight,
        startPadTop: paddingRef.current.padTop,
        startPadBottom: paddingRef.current.padBottom,
        startRotation: rotationRef.current,
        fixedCornerBoardX,
        fixedCornerBoardY,
      };
      circleDragState.active = true;
    },
    [layoutId, layerId],
  );

  const moveResize = useCallback(
    (event: Konva.KonvaEventObject<DragEvent>) => {
      event.cancelBubble = true;
      const start = resizeRef.current;
      if (!start) return;
      const stage = event.target.getStage();
      const pointer = stage?.getPointerPosition();
      if (!pointer || !stage) return;

      // stage.getPointerPosition() returns Stage-pixel coordinates (canvas units ×
      // zoom). Divide by the Stage scale to get canvas-unit deltas that match
      // radius/width/height; without this the resize runs `zoom`× too fast and the
      // frame jumps instead of tracking the cursor (matches ArtworkTextSelectionChrome).
      const stageScale = stage.scaleX() || 1;
      const screenDx = (pointer.x - start.startPointerX) / stageScale;
      const screenDy = (pointer.y - start.startPointerY) / stageScale;

      // The selection frame lives inside the layer's rotated parent Group, so the
      // pointer delta arrives in SCREEN space while the content size grows along
      // the frame's LOCAL axes. Un-rotate the delta by the layer rotation grabbed
      // at drag start so the dragged corner tracks the cursor when the oval (or a
      // flipped oval) is rotated — matches ArtworkTextSelectionChrome.
      const theta = (start.startRotation * Math.PI) / 180;
      const cos = Math.cos(theta);
      const sin = Math.sin(theta);
      const localDx = screenDx * cos + screenDy * sin;
      const localDy = -screenDx * sin + screenDy * cos;

      const { contentWidth, contentHeight } = computeResizeGeometry(start, localDx, localDy);

      const nextRadius = contentWidth / 2;
      const nextRadiusY = contentHeight / 2;
      const nextFontSize = getNextFontSize(start, nextRadius, nextRadiusY);

      // Hold the OPPOSITE corner fixed in BOARD space. The new content box has
      // half-extents (nextRadius, nextRadiusY); the fixed corner sits at
      // (signX * nextRadius, signY * nextRadiusY) in the oval's LOCAL space, so
      // the board-space center must be fixedCorner - R(theta) * localFixed. Then
      // xCoordinate/yCoordinate (the content box's top-left) = center - (rx, ry).
      const [signX, signY] = fixedCornerSign(start.anchor);
      const localFX = signX * nextRadius;
      const localFY = signY * nextRadiusY;
      const centerX = start.fixedCornerBoardX - (localFX * cos - localFY * sin);
      const centerY = start.fixedCornerBoardY - (localFX * sin + localFY * cos);
      const nextX = centerX - nextRadius;
      const nextY = centerY - nextRadiusY;

      // Previewed on this layer only; the store takes it on drag end.
      setTextDragPreview(layerId, {
        position: { x: nextX, y: nextY },
        bounds: { width: contentWidth, height: contentHeight, rotation: start.startRotation },
        font: { size: nextFontSize },
        warp: {
          type: 'circle',
          payload: {
            ...start.startPayload,
            radius: nextRadius,
            radiusY: nextRadiusY,
            centerX: nextRadius,
            centerY: nextRadiusY,
          },
        },
      });
    },
    [layerId],
  );

  const endResize = useCallback(
    (event: Konva.KonvaEventObject<DragEvent>) => {
      event.cancelBubble = true;
      if (resizeRef.current) {
        resizeRef.current = null;
        circleDragState.active = false;
        circleDragState.justDragged = true;
        commitTextDragPreview(layoutId, layerId);
      }
    },
    [layoutId, layerId],
  );

  const startRotate = useCallback(
    (event: Konva.KonvaEventObject<DragEvent>) => {
      event.cancelBubble = true;
      const stage = event.target.getStage();
      if (!stage) return;
      const pointer = stage.getPointerPosition();
      if (!pointer) return;
      const layer = findCircleTextLayer(layoutId, layerId);
      if (!layer) return;

      const chromeGroup = event.target.getParent()?.getParent();
      if (!chromeGroup) return;
      const parentGroup = chromeGroup.getParent();
      if (!parentGroup) return;

      const absTransform = parentGroup.getAbsoluteTransform();
      const center = absTransform.point({
        x: frameDimsRef.current.frameWidth / 2,
        y: frameDimsRef.current.frameHeight / 2,
      });
      const startAngle = Math.atan2(pointer.y - center.y, pointer.x - center.x);
      rotateRef.current = {
        centerX: center.x,
        centerY: center.y,
        startAngle,
        startRotation: rotationRef.current,
        width: layer.width,
        height: layer.height,
      };
    },
    [layoutId, layerId],
  );

  const moveRotate = useCallback(
    (event: Konva.KonvaEventObject<DragEvent>) => {
      event.cancelBubble = true;
      const start = rotateRef.current;
      if (!start) return;
      const stage = event.target.getStage();
      const pointer = stage?.getPointerPosition();
      if (!pointer) return;
      const currentAngle = Math.atan2(pointer.y - start.centerY, pointer.x - start.centerX);
      const deltaDeg = ((currentAngle - start.startAngle) * 180) / Math.PI;
      const nextRotation = Math.round(start.startRotation + deltaDeg);

      // Previewed on this layer only; the store takes it on drag end.
      setTextDragPreview(layerId, {
        bounds: { width: start.width, height: start.height, rotation: nextRotation },
      });
    },
    [layerId],
  );

  const endRotate = useCallback(
    (event: Konva.KonvaEventObject<DragEvent>) => {
      event.cancelBubble = true;
      if (rotateRef.current) {
        rotateRef.current = null;
        circleDragState.justDragged = true;
        commitTextDragPreview(layoutId, layerId);
      }
    },
    [layoutId, layerId],
  );

  // Unmounted mid-drag (selection changed): the store still takes the dragged edit.
  const idsRef = useRef({ layoutId, layerId });
  idsRef.current = { layoutId, layerId };
  useEffect(
    () => () => {
      if (!resizeRef.current && !rotateRef.current) return;
      circleDragState.active = false;
      commitTextDragPreview(idsRef.current.layoutId, idsRef.current.layerId);
    },
    [],
  );

  const z = Math.max(zoom, 0.0001);
  const cornerHandleRadius = scaleHandleCanvas(CORNER_HANDLE_RADIUS, z);
  const cornerStrokeWidth = scaleHandleCanvas(PA_CORNER_STROKE_WIDTH, z);

  const cornerProps = {
    radius: cornerHandleRadius,
    fill: PA_HANDLE_FILL,
    stroke: PA_HANDLE_BRAND,
    strokeWidth: cornerStrokeWidth,
    draggable: true,
    dragBoundFunc: pinNode,
    onDragMove: moveResize,
    onDragEnd: endResize,
  } as const;

  const contentWidth = frameWidth - padLeft - padRight;
  const contentHeight = frameHeight - padTop - padBottom;
  const left = padLeft;
  const top = padTop;
  const right = padLeft + contentWidth;
  const bottom = padTop + contentHeight;
  const cornerHandles = [
    { anchor: 'top-left', x: left, y: top, paName: 'top-left' },
    { anchor: 'top-right', x: right, y: top, paName: 'top-right' },
    { anchor: 'bottom-left', x: left, y: bottom, paName: 'bottom-left' },
    { anchor: 'bottom-right', x: right, y: bottom, paName: 'bottom-right' },
  ] satisfies Array<{ anchor: ResizeAnchor; x: number; y: number; paName: string }>;

  return (
    <Group>
      <ArtworkHoverBorder x={left} y={top} frameWidth={contentWidth} frameHeight={contentHeight} />

      {cornerHandles.map((h) => (
        <Circle
          key={h.anchor}
          {...cornerProps}
          x={h.x}
          y={h.y}
          onDragStart={(e) => startResize(h.anchor, e)}
          onMouseEnter={handleCursor(getPrintAreaResizeCursor(h.paName, rotation))}
          onMouseLeave={handleCursorReset}
        />
      ))}

      <RotateHandle
        centerX={left + contentWidth / 2}
        frameBottom={bottom}
        rotateIcon={rotateIcon}
        zoom={zoom}
        onDragStart={startRotate}
        onDragMove={moveRotate}
        onDragEnd={endRotate}
      />
    </Group>
  );
}
