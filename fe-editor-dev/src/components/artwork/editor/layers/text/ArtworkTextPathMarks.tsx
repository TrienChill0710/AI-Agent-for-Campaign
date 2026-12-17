'use client';

import type React from 'react';
import { Shape } from 'react-konva';
import type { PathCommand } from '@makeit-pod/core/artwork/engines/path/types';
import { useCaretBlink } from './useCaretBlink';

type ArtworkTextPathMarksProps = {
  paths: readonly PathCommand[][];
  offsetX: number;
  offsetY: number;
  fill: string;
  blink?: boolean;
};

function PathShape({ paths, offsetX, offsetY, fill }: Omit<ArtworkTextPathMarksProps, 'blink'>) {
  return (
    <Shape
      listening={false}
      sceneFunc={(context) => {
        const ctx = context as unknown as CanvasRenderingContext2D;
        ctx.save();
        ctx.translate(offsetX, offsetY);
        ctx.beginPath();
        for (const path of paths) {
          for (const cmd of path) {
            if (cmd.type === 'M') ctx.moveTo(cmd.x, cmd.y);
            else if (cmd.type === 'L') ctx.lineTo(cmd.x, cmd.y);
            else if (cmd.type === 'C')
              ctx.bezierCurveTo(cmd.x1, cmd.y1, cmd.x2, cmd.y2, cmd.x, cmd.y);
            else if (cmd.type === 'Q') ctx.quadraticCurveTo(cmd.x1, cmd.y1, cmd.x, cmd.y);
            else ctx.closePath();
          }
        }
        ctx.fillStyle = fill;
        ctx.fill();
        ctx.restore();
      }}
    />
  );
}

function BlinkingPathShape(props: Omit<ArtworkTextPathMarksProps, 'blink'>) {
  const visible = useCaretBlink();
  return visible ? <PathShape {...props} /> : null;
}

export default function ArtworkTextPathMarks({
  blink = false,
  ...props
}: ArtworkTextPathMarksProps): React.ReactElement | null {
  if (props.paths.length === 0) return null;
  return blink ? <BlinkingPathShape {...props} /> : <PathShape {...props} />;
}
