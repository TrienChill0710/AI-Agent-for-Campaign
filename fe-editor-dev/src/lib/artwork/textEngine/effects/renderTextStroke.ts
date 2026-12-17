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
import { getStrokeOutlinePaths } from '@/lib/artwork/textEngine/effects/strokeOutline';

export type TextEffectCanvasLayer = {
  canvas: HTMLCanvasElement;
  x: number;
  y: number;
  width: number;
  height: number;
};

export function renderTextStroke(
  layer: ArtworkTextLayer,
  mask: TextMask,
  desiredScale: number,
): TextEffectCanvasLayer | null {
  if (!layer.stroke.enabled || layer.stroke.weight <= 0) return null;

  const padding = layer.stroke.weight * 2 + 4;
  const width = mask.bounds.width + padding * 2;
  const height = mask.bounds.height + padding * 2;
  const scale = clampEffectScale(desiredScale, width, height);
  const canvas = createCanvas(width * scale, height * scale);
  const ctx = getCanvasContext(canvas);
  const offsetX = padding - mask.bounds.x;
  const offsetY = padding - mask.bounds.y;
  ctx.scale(scale, scale);
  const strokePaths =
    layer.stroke.position === 'outside' ? mask.paths : getStrokeOutlinePaths(mask, scale);

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  if (layer.stroke.colorMode === 'gradient') {
    const gradient = ctx.createLinearGradient(padding, 0, padding + mask.bounds.width, 0);
    gradient.addColorStop(0, gradientStopToRgba(layer.stroke.gradient.start));
    gradient.addColorStop(1, gradientStopToRgba(layer.stroke.gradient.end));
    ctx.strokeStyle = gradient;
  } else {
    ctx.strokeStyle = hexToRgba(layer.stroke.color, layer.stroke.opacity);
  }
  ctx.lineWidth =
    layer.stroke.position === 'center' ? layer.stroke.weight : layer.stroke.weight * 2;
  drawPathCommands(ctx, strokePaths, offsetX, offsetY);
  ctx.stroke();
  ctx.restore();

  if (layer.stroke.position !== 'center') {
    ctx.save();
    ctx.globalCompositeOperation =
      layer.stroke.position === 'inside' ? 'destination-in' : 'destination-out';
    drawPathCommands(ctx, mask.paths, offsetX, offsetY);
    ctx.fillStyle = '#000';
    ctx.fill('nonzero');
    ctx.restore();
  }

  return {
    canvas,
    x: mask.bounds.x - padding,
    y: mask.bounds.y - padding,
    // The canvas is a whole number of pixels; draw it at that size so its content is
    // not squeezed by the rounding.
    width: canvas.width / scale,
    height: canvas.height / scale,
  };
}
