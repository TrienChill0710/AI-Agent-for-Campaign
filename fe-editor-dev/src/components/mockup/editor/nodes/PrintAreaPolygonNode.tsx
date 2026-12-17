'use client';

import { useRef } from 'react';
import { Line } from 'react-konva';
import type Konva from 'konva';
import type { PrintAreaData } from '@makeit-pod/core/mockup/model/mockup';
import { konvaSkewToDeg, skewDegToKonva } from '@makeit-pod/core/shared/geometry/skew';
import { normalizeRotationDeg } from '@makeit-pod/core/shared/geometry/normalizeRotationDeg';
import { PRINT_AREA_PLACEHOLDER_FILL } from '@/lib/editor/printAreaPlaceholder';

interface Props {
  data: PrintAreaData;
  /** Khóa tạm thời (read-only) trong transform mode mà không clone data. */
  forceLocked?: boolean;
  effectiveRotation: number;
  effectiveScaleY: number;
  onSelect: (id: string, e?: Konva.KonvaEventObject<MouseEvent | TouchEvent>) => void;
  onTransformEnd: (id: string, attrs: Partial<PrintAreaData>) => void;
}

export function PrintAreaPolygonNode({
  data,
  forceLocked = false,
  effectiveRotation,
  effectiveScaleY,
  onSelect,
  onTransformEnd,
}: Props) {
  const lineRef = useRef<Konva.Line>(null);
  const flatPoints = (data.points ?? []).flatMap((p) => [p.x, p.y]);

  const handlePolygonDragEnd = (e: Konva.KonvaEventObject<DragEvent>) => {
    const dx = e.target.x();
    const dy = e.target.y();
    e.target.x(0);
    e.target.y(0);
    const newPoints = (data.points ?? []).map((p) => ({ x: p.x + dx, y: p.y + dy }));
    onTransformEnd(data.id, { points: newPoints, left: 0, top: 0 });
  };

  const handlePolygonTransformEnd = () => {
    const node = lineRef.current;
    if (!node) return;
    const sx = node.scaleX();
    const sy = node.scaleY();
    const pr = data.skewPresetRotate ?? 0;
    const baseRotation = normalizeRotationDeg(node.rotation() - pr);

    // Bake the raw scale into the polygon points and reset scale to ±1 so
    // repeated resizes don't compound. `effectiveScaleY` (passed as prop to
    // <Line scaleY=...>) = data.scaleY * skewPresetScaleY — after we commit
    // scaleY=signY, the next render recomputes effectiveScaleY from the new
    // data, so the skew preset is preserved without baking psy here.
    const signX = sx < 0 ? -1 : 1;
    const signY = sy < 0 ? -1 : 1;
    const bakedPoints = (data.points ?? []).map((p) => ({
      x: p.x * Math.abs(sx),
      y: p.y * Math.abs(sy),
    }));
    node.scaleX(signX);
    node.scaleY(signY);
    node.points(bakedPoints.flatMap((p) => [p.x, p.y]));

    node.rotation(baseRotation + pr);
    onTransformEnd(data.id, {
      points: bakedPoints,
      scaleX: signX,
      scaleY: signY,
      rotation: baseRotation,
      skewX: Math.round(konvaSkewToDeg(node.skewX())),
      skewY: Math.round(konvaSkewToDeg(node.skewY())),
    });
  };

  return (
    <Line
      ref={lineRef}
      id={data.id}
      name={`printArea_${data.id}`}
      points={flatPoints}
      closed={true}
      x={0}
      y={0}
      scaleX={data.scaleX}
      scaleY={effectiveScaleY}
      rotation={effectiveRotation}
      skewX={skewDegToKonva(data.skewX)}
      skewY={skewDegToKonva(data.skewY)}
      visible={data.visible}
      draggable={!forceLocked && !data.locked}
      listening={!forceLocked && !data.locked}
      strokeEnabled={false}
      fill={PRINT_AREA_PLACEHOLDER_FILL}
      opacity={data.opacity}
      onClick={(e) => onSelect(data.id, e)}
      onTap={(e) => onSelect(data.id, e)}
      onDragEnd={handlePolygonDragEnd}
      onTransformEnd={handlePolygonTransformEnd}
    />
  );
}
