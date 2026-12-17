import { paintPlacedSpec } from '@makeit-pod/core/painter/paintPlacedSpec';
import type { RenderContext2D, RenderLayer } from '@makeit-pod/core/painter/types';
import type { BakedLayerContent } from '@/lib/artwork/bakedLayerSpec';

function createLayer(width: number, height: number): RenderLayer {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('No 2D context');
  return { context: context as RenderContext2D, image: canvas };
}

export function rasteriseBakedContent(
  content: BakedLayerContent,
  width: number,
  height: number,
): HTMLCanvasElement | null {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const { pixelSize } = content.placed;
  const sx = width / pixelSize.width;
  const sy = height / pixelSize.height;
  ctx.setTransform(sx, 0, 0, sy, 0, 0);
  paintPlacedSpec(ctx as RenderContext2D, content.placed, {
    assets: { image: (key) => content.assets.get(key) ?? null },
    createLayer,
    surface: { transform: [sx, 0, 0, sy, 0, 0], width, height },
  });
  return canvas;
}

export function releaseCanvas(canvas: HTMLCanvasElement): void {
  canvas.width = 0;
  canvas.height = 0;
}
