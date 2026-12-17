'use client';

import type { ArtworkUnknownKindLayer } from '@makeit-pod/core/artwork/model/layout';
import type React from 'react';
import { Group, Rect, Text } from 'react-konva';

const FILL = 'rgba(255, 77, 79, 0.06)';
const STROKE = '#ff4d4f';
const TEXT = '#cf1322';

const numberOr = (value: unknown, fallback: number) =>
  typeof value === 'number' && Number.isFinite(value) ? value : fallback;

/**
 * Where a runtime plugin layer the editor could not read sits on its board: a dashed box at
 * its saved frame, so the seller sees it is there and not drawn. Not selectable; the layer
 * is kept unchanged on save and left out of every bake.
 */
export default function UnreadableRuntimeLayer({
  layer,
  label,
}: {
  layer: ArtworkUnknownKindLayer;
  label: string;
}): React.ReactElement | null {
  const raw = layer.raw as unknown as Record<string, unknown>;
  const width = numberOr(raw.width, 0);
  const height = numberOr(raw.height, 0);
  if (width <= 0 || height <= 0) return null;
  const x = numberOr(raw.xCoordinate, 0);
  const y = numberOr(raw.yCoordinate, 0);
  return (
    <Group
      x={x + width / 2}
      y={y + height / 2}
      offsetX={width / 2}
      offsetY={height / 2}
      rotation={numberOr(raw.rotation, 0)}
      listening={false}
    >
      <Rect
        width={width}
        height={height}
        fill={FILL}
        stroke={STROKE}
        strokeWidth={1}
        strokeScaleEnabled={false}
        dash={[6, 4]}
      />
      <Text
        text={label}
        width={width}
        height={height}
        padding={8}
        align='center'
        verticalAlign='middle'
        fontSize={Math.max(10, Math.min(16, height / 6))}
        fill={TEXT}
      />
    </Group>
  );
}
