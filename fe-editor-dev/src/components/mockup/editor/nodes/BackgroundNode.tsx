'use client';

import { Rect } from 'react-konva';
import { useMockupEditorStore } from '@/stores/mockup';

interface BackgroundNodeProps {
  /** Passing null explicitly — the background is just a color fill */
  src: string | null;
  /** Stage width */
  width: number;
  /** Stage height */
  height: number;
}

function hexToRgba(hex: string, opacity: number): [number, number, number, number] {
  const r = parseInt(hex.slice(1, 3), 16) || 0;
  const g = parseInt(hex.slice(3, 5), 16) || 0;
  const b = parseInt(hex.slice(5, 7), 16) || 0;
  return [r, g, b, opacity / 100];
}

/**
 * Renders the canvas background as a solid-color or linear gradient Rect.
 *
 * The background layer sits behind all other content and represents the
 * "Background" layer in the layer panel. It uses the `backgroundTransform`
 * store state for color, opacity, and gradient configuration.
 */
export const BackgroundNode = ({ width, height }: BackgroundNodeProps) => {
  const bg = useMockupEditorStore((s) => s.backgroundTransform);

  if (bg.mode === 'gradient') {
    const startRgba = hexToRgba(bg.gradientStart.color, bg.gradientStart.opacity);
    const endRgba = hexToRgba(bg.gradientEnd.color, bg.gradientEnd.opacity);

    return (
      <Rect
        x={0}
        y={0}
        width={width}
        height={height}
        fillLinearGradientStartPoint={{ x: 0, y: 0 }}
        fillLinearGradientEndPoint={{ x: width, y: 0 }}
        fillLinearGradientColorStops={[
          0,
          `rgba(${startRgba[0]},${startRgba[1]},${startRgba[2]},${startRgba[3]})`,
          1,
          `rgba(${endRgba[0]},${endRgba[1]},${endRgba[2]},${endRgba[3]})`,
        ]}
        listening={false}
        perfectDrawEnabled={false}
      />
    );
  }

  return (
    <Rect
      x={0}
      y={0}
      width={width}
      height={height}
      fill={bg.color}
      opacity={bg.opacity / 100}
      listening={false}
      perfectDrawEnabled={false}
    />
  );
};

export default BackgroundNode;
