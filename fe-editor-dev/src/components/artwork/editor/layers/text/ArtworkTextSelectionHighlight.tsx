'use client';

import type React from 'react';
import { Rect } from 'react-konva';
import type { TextSelectionRect } from '@makeit-pod/core/artwork/engines/text/selection';

type ArtworkTextSelectionHighlightProps = {
  rects: readonly TextSelectionRect[];
  offsetX: number;
  offsetY: number;
};

const SELECTION_FILL = '#badefe';

export default function ArtworkTextSelectionHighlight({
  rects,
  offsetX,
  offsetY,
}: ArtworkTextSelectionHighlightProps): React.ReactElement | null {
  if (rects.length === 0) return null;

  return (
    <>
      {rects.map((rect, index) => (
        <Rect
          key={index}
          x={rect.x + offsetX}
          y={rect.top + offsetY}
          width={rect.width}
          height={rect.height}
          fill={SELECTION_FILL}
          listening={false}
        />
      ))}
    </>
  );
}
