import type { TextMask } from '@makeit-pod/core/artwork/engines/text/types';
import type { ArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/schema';
import {
  clampEffectScale,
  createCanvas,
  getCanvasContext,
} from '@/lib/artwork/textEngine/utils/canvas';
import {
  computeShadowGradientSpan,
  computeShadowPadding,
  type ShadowParams,
} from '@makeit-pod/core/artwork/engines/text/shadowGeometry';
import { resolveShadowStyle } from './resolveShadowStyle';
import { getDropShadowRasterScale, rasterizeMask, renderShadowCanvas } from './shadowMask';
import type { TextEffectCanvasLayer } from './renderTextStroke';

export function renderTextShadow(
  layer: ArtworkTextLayer,
  mask: TextMask,
  desiredScale: number,
): TextEffectCanvasLayer | null {
  if (!layer.shadow.enabled) return null;

  const params: ShadowParams = {
    ...resolveShadowStyle(layer.shadow.style, layer.shadow.blur),
    color: layer.shadow.color,
    offset: layer.shadow.offset,
    angle: layer.shadow.angle,
    outlineWidth: layer.shadow.outlineWidth,
    fontSize: layer.font.size,
    colorMode: layer.shadow.colorMode,
    gradientStart: layer.shadow.gradient.start.color,
    gradientEnd: layer.shadow.gradient.end.color,
  };

  const padding = computeShadowPadding(params);
  const width = mask.bounds.width + padding.left + padding.right;
  const height = mask.bounds.height + padding.top + padding.bottom;
  const scale = getDropShadowRasterScale(params, clampEffectScale(desiredScale, width, height));
  const offsetX = padding.left - mask.bounds.x;
  const offsetY = padding.top - mask.bounds.y;

  const needsRasterMask = params.style === 'drop' || params.style === 'line';
  const pxWidth = Math.ceil(width * scale);
  const pxHeight = Math.ceil(height * scale);
  const maskCanvas = needsRasterMask
    ? rasterizeMask(mask, padding, scale).canvas
    : createCanvas(1, 1);

  const canvas = renderShadowCanvas(
    pxWidth,
    pxHeight,
    maskCanvas,
    { ...params, fontSize: params.fontSize * scale },
    { paths: mask.paths, bounds: mask.bounds, offsetX, offsetY, scale },
    computeShadowGradientSpan(params, mask.bounds, padding, scale),
  );

  const opacity = Math.max(0, Math.min(100, layer.shadow.opacity));
  if (opacity < 100) {
    const ctx = getCanvasContext(canvas);
    ctx.globalCompositeOperation = 'destination-in';
    ctx.fillStyle = `rgba(0,0,0,${opacity / 100})`;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.globalCompositeOperation = 'source-over';
  }

  return {
    canvas,
    x: mask.bounds.x - padding.left,
    y: mask.bounds.y - padding.top,
    // The canvas is a whole number of pixels; draw it at that size so its content is
    // not squeezed by the rounding.
    width: canvas.width / scale,
    height: canvas.height / scale,
  };
}
