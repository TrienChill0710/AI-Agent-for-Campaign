'use client';

import type Konva from 'konva';
import type React from 'react';
import { Group, Image as KonvaImage, Rect } from 'react-konva';
import {
  handleCursor,
  handleCursorReset,
  pinNode,
  scaleHandleCanvas,
} from '@/components/artwork/editor/chrome/canvasUtils';

const HANDLE_SIZE = 24;
const ICON_SIZE = 16;
const HANDLE_GAP = 16;

type RotateHandleProps = {
  /** Center X of the frame (the handle is centered horizontally on it). */
  centerX: number;
  /** Bottom edge Y of the frame; the handle floats below it by a fixed gap. */
  frameBottom: number;
  rotateIcon: HTMLImageElement | null;
  zoom?: number;
  onDragStart: (event: Konva.KonvaEventObject<DragEvent>) => void;
  onDragMove: (event: Konva.KonvaEventObject<DragEvent>) => void;
  onDragEnd: (event: Konva.KonvaEventObject<DragEvent>) => void;
};

/** Shared draggable rotate button (rounded chip + icon) used by text and circle selection frames. */
export default function RotateHandle({
  centerX,
  frameBottom,
  rotateIcon,
  zoom = 1,
  onDragStart,
  onDragMove,
  onDragEnd,
}: RotateHandleProps): React.ReactElement {
  const z = Math.max(zoom, 0.0001);
  const handleSize = scaleHandleCanvas(HANDLE_SIZE, z);
  const iconSize = scaleHandleCanvas(ICON_SIZE, z);
  const handleRadius = handleSize / 2;
  const handleGap = scaleHandleCanvas(HANDLE_GAP, z);
  return (
    <Group x={centerX} y={frameBottom + handleGap + handleRadius}>
      <Rect
        x={-handleRadius}
        y={-handleRadius}
        width={handleSize}
        height={handleSize}
        cornerRadius={handleRadius}
        fill='#F4F4F5'
        shadowColor='rgba(0,0,0,0.12)'
        shadowBlur={scaleHandleCanvas(8, z)}
        shadowOffsetY={scaleHandleCanvas(2, z)}
        shadowEnabled
        draggable
        dragBoundFunc={pinNode}
        onDragStart={onDragStart}
        onDragMove={onDragMove}
        onDragEnd={onDragEnd}
        onMouseEnter={handleCursor('crosshair')}
        onMouseLeave={handleCursorReset}
      />
      <KonvaImage
        x={-iconSize / 2}
        y={-iconSize / 2}
        width={iconSize}
        height={iconSize}
        image={rotateIcon ?? undefined}
        listening={false}
      />
    </Group>
  );
}
