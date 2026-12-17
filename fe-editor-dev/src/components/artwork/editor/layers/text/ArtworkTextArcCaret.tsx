'use client';

import type React from 'react';
import { Arc } from 'react-konva';
import type { CircleCaretGeometry } from '@makeit-pod/core/artwork/engines/text/caret';
import { useCaretBlink } from './useCaretBlink';

type ArtworkTextArcCaretProps = {
  arc: CircleCaretGeometry;
  color: string;
};

export default function ArtworkTextArcCaret({
  arc,
  color,
}: ArtworkTextArcCaretProps): React.ReactElement | null {
  const visible = useCaretBlink();
  if (!visible) return null;

  return (
    <Arc
      x={arc.centerX}
      y={arc.centerY}
      innerRadius={arc.innerRadius}
      outerRadius={arc.outerRadius}
      angle={arc.angleWidth * (180 / Math.PI)}
      rotation={arc.angleStart * (180 / Math.PI)}
      fill={color}
      listening={false}
    />
  );
}
