'use client';

import { Shape } from 'react-konva';
import type { Quad } from '@makeit-pod/core/shared/geometry/homography';
import { paintPrintAreaPlaceholder } from '@/lib/editor/printAreaPlaceholder';

interface Props {
  getQuad: () => Quad | null;
}

export const PrintAreaPlaceholder = ({ getQuad }: Props) => (
  <Shape
    listening={false}
    sceneFunc={(context) => {
      const quad = getQuad();
      if (quad) paintPrintAreaPlaceholder(context._context, quad);
    }}
  />
);
