'use client';

import type React from 'react';
import { Rect } from 'react-konva';
import { useCaretBlink } from './useCaretBlink';

type ArtworkTextRectCaretProps = {
  x: number;
  top: number;
  height: number;
  width: number;
  color: string;
};

export default function ArtworkTextRectCaret({
  x,
  top,
  height,
  width,
  color,
}: ArtworkTextRectCaretProps): React.ReactElement | null {
  const visible = useCaretBlink();
  if (!visible) return null;

  return <Rect x={x} y={top} width={width} height={height} fill={color} listening={false} />;
}
