import type { ArtworkLayoutBackgroundConfig } from '@makeit-pod/core/artwork/model/layout';
import { DEFAULT_LAYOUT_BACKGROUND } from '@makeit-pod/core/artwork/model/layoutDefaults';
import { hexToRgba } from '@makeit-pod/core/shared/color/hexToRgba';

export type KonvaBackgroundProps = {
  fill?: string;
  fillLinearGradientStartPoint?: { x: number; y: number };
  fillLinearGradientEndPoint?: { x: number; y: number };
  fillLinearGradientColorStops?: Array<number | string>;
};

/**
 * Resolve a layout background config into Konva `Rect` fill props.
 *
 * - `transparent` → no fill (hit-only).
 * - `white` → solid white.
 * - `black` → solid dark.
 * - `custom` solid → rgba fill.
 * - `custom` gradient → left→right linear gradient color stops.
 */
export function resolveLayoutBackgroundKonva(
  background: ArtworkLayoutBackgroundConfig | undefined,
  width: number,
  height: number,
): KonvaBackgroundProps {
  const bg = background ?? DEFAULT_LAYOUT_BACKGROUND;

  if (bg.mode === 'transparent') return {};

  if (bg.mode === 'white') return { fill: '#FFFFFF' };
  if (bg.mode === 'black') return { fill: '#18181B' };

  if (bg.customMode === 'gradient') {
    const { start, end } = bg.customGradient;
    return {
      fillLinearGradientStartPoint: { x: 0, y: height / 2 },
      fillLinearGradientEndPoint: { x: width, y: height / 2 },
      fillLinearGradientColorStops: [
        0,
        hexToRgba(start.color, start.opacity),
        1,
        hexToRgba(end.color, end.opacity),
      ],
    };
  }

  return { fill: hexToRgba(bg.customColorHex, bg.customOpacity) };
}
