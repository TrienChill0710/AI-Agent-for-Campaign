import type { ArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/schema';
import type { TextGeometry } from '@makeit-pod/core/artwork/engines/text/types';
import { drawPathCommands } from './pathCanvasRenderer';
import { boundsFromPaths } from '@makeit-pod/core/artwork/engines/text/mask';
import { hexToRgba } from '@makeit-pod/core/shared/color/hexToRgba';
import { gradientStopToRgba } from '@makeit-pod/core/shared/color/gradient';

export function renderVectorText(
  ctx: CanvasRenderingContext2D,
  geometry: TextGeometry,
  layer: ArtworkTextLayer,
) {
  ctx.save();
  if (layer.fill.colorMode === 'gradient') {
    const { x, width } = boundsFromPaths(geometry.paths) ?? geometry.bounds;
    const gradient = ctx.createLinearGradient(x, 0, x + width, 0);
    gradient.addColorStop(0, gradientStopToRgba(layer.fill.gradient.start));
    gradient.addColorStop(1, gradientStopToRgba(layer.fill.gradient.end));
    ctx.fillStyle = gradient;
  } else {
    ctx.fillStyle = hexToRgba(layer.fill.color, layer.fill.opacity);
  }
  drawPathCommands(ctx, geometry.paths);
  ctx.fill('nonzero');
  ctx.restore();
}
