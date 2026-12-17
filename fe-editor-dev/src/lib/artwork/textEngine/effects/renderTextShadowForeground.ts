import type { TextMask } from '@makeit-pod/core/artwork/engines/text/types';
import type { ArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/schema';
import {
  clampEffectScale,
  createCanvas,
  getCanvasContext,
} from '@/lib/artwork/textEngine/utils/canvas';
import { hexToRgba } from '@makeit-pod/core/shared/color/hexToRgba';
import { gradientStopToRgba } from '@makeit-pod/core/shared/color/gradient';
import { drawPathCommands } from '@/lib/artwork/textEngine/render/pathCanvasRenderer';
import { getUnionOutlinePaths } from '@/lib/artwork/textEngine/effects/strokeOutline';
import {
  computeShadowGradientSpan,
  type ShadowParams,
} from '@makeit-pod/core/artwork/engines/text/shadowGeometry';
import {
  getDetailed3dInnerMask,
  rasterizeMask,
  renderDetailed3dForeground,
  type ErosionSource,
} from './shadowMask';
import type { TextEffectCanvasLayer } from './renderTextStroke';

const FOREGROUND_PADDING = 8;

export function renderTextShadowForeground(
  layer: ArtworkTextLayer,
  mask: TextMask,
  desiredScale: number,
): TextEffectCanvasLayer | null {
  if (!layer.shadow.enabled || layer.shadow.style !== 'outline') return null;

  const params: ShadowParams = {
    style: layer.shadow.style,
    color: layer.shadow.color,
    offset: layer.shadow.offset,
    angle: layer.shadow.angle,
    blur: layer.shadow.blur,
    outlineWidth: layer.shadow.outlineWidth,
    fontSize: layer.font.size,
    colorMode: layer.shadow.colorMode,
    gradientStart: layer.shadow.gradient.start.color,
    gradientEnd: layer.shadow.gradient.end.color,
  };
  const padding = {
    left: FOREGROUND_PADDING,
    top: FOREGROUND_PADDING,
    right: FOREGROUND_PADDING,
    bottom: FOREGROUND_PADDING,
  };
  const width = mask.bounds.width + padding.left + padding.right;
  const height = mask.bounds.height + padding.top + padding.bottom;
  const scale = clampEffectScale(desiredScale, width, height);
  const { canvas: maskCanvas, offsetX, offsetY } = rasterizeMask(mask, padding, scale);
  const pxWidth = maskCanvas.width;
  const pxHeight = maskCanvas.height;
  const scaledFontSize = layer.font.size * scale;
  const source: ErosionSource = {
    paths: mask.paths,
    bounds: mask.bounds,
    outline: getUnionOutlinePaths(mask, scale),
    offsetX,
    offsetY,
    scale,
  };

  const canvas = renderDetailed3dForeground(
    pxWidth,
    pxHeight,
    maskCanvas,
    source,
    layer.shadow.colorMode === 'gradient'
      ? {
          mode: 'gradient',
          start: layer.shadow.gradient.start.color,
          end: layer.shadow.gradient.end.color,
        }
      : { mode: 'solid', color: layer.shadow.color },
    layer.shadow.secondaryColorMode === 'gradient'
      ? {
          mode: 'gradient',
          start: layer.shadow.secondaryGradient.start.color,
          end: layer.shadow.secondaryGradient.end.color,
        }
      : { mode: 'solid', color: layer.shadow.secondaryColor },
    scaledFontSize,
    computeShadowGradientSpan(params, mask.bounds, padding, scale),
  );
  const ctx = getCanvasContext(canvas);

  const innerMask = getDetailed3dInnerMask(
    pxWidth,
    pxHeight,
    maskCanvas,
    source,
    layer.shadow.offset,
    layer.shadow.angle,
    scaledFontSize,
  );

  const textCanvas = createCanvas(pxWidth, pxHeight);
  const textCtx = getCanvasContext(textCanvas);
  textCtx.scale(scale, scale);
  if (layer.fill.colorMode === 'gradient') {
    const fillGradient = textCtx.createLinearGradient(
      padding.left,
      0,
      padding.left + mask.bounds.width,
      0,
    );
    fillGradient.addColorStop(0, gradientStopToRgba(layer.fill.gradient.start));
    fillGradient.addColorStop(1, gradientStopToRgba(layer.fill.gradient.end));
    textCtx.fillStyle = fillGradient;
  } else {
    textCtx.fillStyle = hexToRgba(layer.fill.color, layer.fill.opacity);
  }
  drawPathCommands(textCtx, mask.paths, offsetX, offsetY);
  textCtx.fill('nonzero');
  textCtx.setTransform(1, 0, 0, 1, 0, 0);
  textCtx.globalCompositeOperation = 'destination-in';
  textCtx.drawImage(innerMask, 0, 0);
  textCtx.globalCompositeOperation = 'source-over';

  ctx.drawImage(textCanvas, 0, 0);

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
