'use client';

import type React from 'react';
import { useMemo } from 'react';
import { Line } from 'react-konva';
import { PA_HANDLE_BRAND, PA_TRANSFORM_BORDER_WIDTH } from '@/lib/editor/printAreaHandleStyles';
import { ARTWORK_CHROME_NODE_NAME } from '@/lib/artwork/objectThumbnail';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import { scaleHandleCanvas } from '@/components/artwork/editor/chrome/canvasUtils';

type ArtworkHoverBorderProps = {
  frameWidth: number;
  frameHeight: number;
  x?: number;
  y?: number;
  stroke?: string;
  /** On-screen line width. */
  lineWidth?: number;
};

export default function ArtworkHoverBorder({
  frameWidth,
  frameHeight,
  x = 0,
  y = 0,
  stroke = PA_HANDLE_BRAND,
  lineWidth,
}: ArtworkHoverBorderProps): React.ReactElement {
  const zoom = useArtworkEditorStore((s) => s.camera.zoom);
  const strokeWidth = useMemo(
    () => scaleHandleCanvas(lineWidth ?? PA_TRANSFORM_BORDER_WIDTH, zoom),
    [zoom, lineWidth],
  );

  return (
    <Line
      name={ARTWORK_CHROME_NODE_NAME}
      x={x}
      y={y}
      points={[0, 0, frameWidth, 0, frameWidth, frameHeight, 0, frameHeight]}
      closed
      stroke={stroke}
      strokeWidth={strokeWidth}
      lineJoin='round'
      listening={false}
    />
  );
}
