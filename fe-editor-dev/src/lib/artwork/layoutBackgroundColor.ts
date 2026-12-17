import type { ArtworkColor } from '@makeit-pod/core/artwork/model/layer.base';
import type { ArtworkLayoutBackgroundConfig } from '@makeit-pod/core/artwork/model/layout';

export function layoutBackgroundToColor(background: ArtworkLayoutBackgroundConfig): ArtworkColor {
  if (background.mode === 'transparent') return { hex: background.customColorHex, alpha: 0 };
  if (background.mode === 'white') return { hex: '#FFFFFF', alpha: 100 };
  if (background.mode === 'black') return { hex: '#18181B', alpha: 100 };
  if (background.customMode === 'gradient') {
    const { color, opacity } = background.customGradient.start;
    return { hex: color, alpha: opacity };
  }
  return { hex: background.customColorHex, alpha: background.customOpacity };
}

export function colorToLayoutBackground(
  color: ArtworkColor,
): Pick<ArtworkLayoutBackgroundConfig, 'mode' | 'customMode' | 'customColorHex' | 'customOpacity'> {
  const alpha = color.alpha ?? 100;
  return {
    mode: alpha === 0 ? 'transparent' : 'custom',
    customMode: 'solid',
    customColorHex: color.hex,
    customOpacity: alpha,
  };
}
