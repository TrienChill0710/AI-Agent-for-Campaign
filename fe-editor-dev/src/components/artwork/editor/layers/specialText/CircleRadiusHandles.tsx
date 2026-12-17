'use client';

import type Konva from 'konva';
import type React from 'react';
import { useEffect, useRef } from 'react';
import { Circle } from 'react-konva';
import type { ArtworkTextCircleWarpPayload } from '@makeit-pod/core/artwork/layers/text/warp/engine/types';
import { isArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/schema';
import {
  handleCursor,
  handleCursorReset,
  pinNode,
} from '@/components/artwork/editor/chrome/canvasUtils';
import { PA_HANDLE_BRAND, PA_HANDLE_FILL } from '@/lib/editor/printAreaHandleStyles';
import { isSelectableArtworkLayer } from '@/lib/artwork/layerSet';
import { circleDragState } from '@/lib/artwork/warpText/circle/circleDragState';
import { commitTextDragPreview, setTextDragPreview } from '@/lib/artwork/warpText/textDragPreview';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';

const HANDLE_RADIUS = 3.5;
const HANDLE_STROKE_WIDTH = 1.2;
const MIN_RADIUS = 16;

type Side = 'top' | 'right' | 'bottom' | 'left';

type Props = {
  layoutId: string;
  layerId: string;
  payload: ArtworkTextCircleWarpPayload;
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  zoom: number;
};

type DragStart = {
  side: Side;
  toLocal: Konva.Transform;
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  boardCenterX: number;
  boardCenterY: number;
  rotation: number;
  payload: ArtworkTextCircleWarpPayload;
};

function findLayer(layoutId: string, layerId: string) {
  const item = useArtworkEditorStore.getState().layoutItems.find((it) => it.id === layoutId);
  const layer = item?.layers?.find((l) => isSelectableArtworkLayer(l) && l.id === layerId);
  return layer && isSelectableArtworkLayer(layer) && isArtworkTextLayer(layer) ? layer : null;
}

export default function CircleRadiusHandles({
  layoutId,
  layerId,
  payload,
  cx,
  cy,
  rx,
  ry,
  zoom,
}: Props): React.ReactElement {
  const dragRef = useRef<DragStart | null>(null);
  const idsRef = useRef({ layoutId, layerId });
  idsRef.current = { layoutId, layerId };
  useEffect(
    () => () => {
      if (!dragRef.current) return;
      dragRef.current = null;
      circleDragState.active = false;
      commitTextDragPreview(idsRef.current.layoutId, idsRef.current.layerId);
    },
    [],
  );

  const onDragStart = (side: Side) => (e: Konva.KonvaEventObject<DragEvent>) => {
    e.cancelBubble = true;
    const parent = e.target.getParent();
    const layer = findLayer(layoutId, layerId);
    if (!parent || !layer) return;
    const toLocal = parent.getAbsoluteTransform().copy();
    toLocal.invert();
    dragRef.current = {
      side,
      toLocal,
      cx,
      cy,
      rx,
      ry,
      boardCenterX: layer.xCoordinate + rx,
      boardCenterY: layer.yCoordinate + ry,
      rotation: layer.rotation ?? 0,
      payload,
    };
    circleDragState.active = true;
  };

  const onDragMove = (e: Konva.KonvaEventObject<DragEvent>) => {
    e.cancelBubble = true;
    const start = dragRef.current;
    const pointer = e.target.getStage()?.getPointerPosition();
    if (!start || !pointer) return;
    const local = start.toLocal.point(pointer);
    const horizontal = start.side === 'left' || start.side === 'right';
    const sign = start.side === 'right' || start.side === 'bottom' ? 1 : -1;
    const fixed = horizontal ? start.cx - sign * start.rx : start.cy - sign * start.ry;
    const reach = sign * ((horizontal ? local.x : local.y) - fixed);
    const startDiameter = 2 * (horizontal ? start.rx : start.ry);
    const minScale = (2 * MIN_RADIUS) / Math.max(1, Math.min(start.rx, start.ry) * 2);
    const scale = Math.max(minScale, reach / Math.max(1, startDiameter));
    const nextRX = start.rx * scale;
    const nextRY = start.ry * scale;
    const dx = horizontal ? fixed + sign * nextRX - start.cx : 0;
    const dy = horizontal ? 0 : fixed + sign * nextRY - start.cy;
    const theta = (start.rotation * Math.PI) / 180;
    const centerX = start.boardCenterX + dx * Math.cos(theta) - dy * Math.sin(theta);
    const centerY = start.boardCenterY + dx * Math.sin(theta) + dy * Math.cos(theta);
    setTextDragPreview(layerId, {
      position: { x: centerX - nextRX, y: centerY - nextRY },
      bounds: { width: nextRX * 2, height: nextRY * 2, rotation: start.rotation },
      warp: {
        type: 'circle',
        payload: {
          ...start.payload,
          radius: nextRX,
          radiusY: nextRY,
          centerX: nextRX,
          centerY: nextRY,
        },
      },
    });
  };

  const onDragEnd = (e: Konva.KonvaEventObject<DragEvent>) => {
    e.cancelBubble = true;
    if (!dragRef.current) return;
    dragRef.current = null;
    circleDragState.active = false;
    circleDragState.justDragged = true;
    commitTextDragPreview(layoutId, layerId);
  };

  const handles: Array<{ side: Side; x: number; y: number; cursor: string }> = [
    { side: 'top', x: cx, y: cy - ry, cursor: 'ns-resize' },
    { side: 'right', x: cx + rx, y: cy, cursor: 'ew-resize' },
    { side: 'bottom', x: cx, y: cy + ry, cursor: 'ns-resize' },
    { side: 'left', x: cx - rx, y: cy, cursor: 'ew-resize' },
  ];

  return (
    <>
      {handles.map((h) => (
        <Circle
          key={h.side}
          x={h.x}
          y={h.y}
          radius={HANDLE_RADIUS / zoom}
          fill={PA_HANDLE_FILL}
          stroke={PA_HANDLE_BRAND}
          strokeWidth={HANDLE_STROKE_WIDTH / zoom}
          hitStrokeWidth={8 / zoom}
          draggable
          dragBoundFunc={pinNode}
          onMouseEnter={handleCursor(h.cursor)}
          onMouseLeave={handleCursorReset}
          onDragStart={onDragStart(h.side)}
          onDragMove={onDragMove}
          onDragEnd={onDragEnd}
        />
      ))}
    </>
  );
}
