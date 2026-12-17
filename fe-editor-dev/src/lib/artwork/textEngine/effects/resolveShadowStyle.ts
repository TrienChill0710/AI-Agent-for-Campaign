import type { ArtworkTextShadowStyle } from '@makeit-pod/core/artwork/engines/text/types';

const GLOW_BLUR_PERCENT = 60;

/**
 * Echo and Glow are drop-shadow looks: Echo is a hard copy (no blur), Glow a wide soft one.
 * Interim copy of the core helper, to be removed once `@makeit-pod/core` ships `resolveShadowStyle`.
 */
export function resolveShadowStyle(
  style: ArtworkTextShadowStyle | 'echo' | 'glow',
  blur: number,
): { style: ArtworkTextShadowStyle; blur: number } {
  if (style === 'echo') return { style: 'drop', blur: 0 };
  if (style === 'glow') return { style: 'drop', blur: GLOW_BLUR_PERCENT };
  return { style, blur };
}
