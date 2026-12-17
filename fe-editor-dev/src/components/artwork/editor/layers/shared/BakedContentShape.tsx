'use client';

import type Konva from 'konva';
import { useCallback, useEffect, useMemo } from 'react';
import { Shape } from 'react-konva';
import { paintPlacedSpec } from '@makeit-pod/core/painter/paintPlacedSpec';
import type { RenderContext2D, RenderLayer } from '@makeit-pod/core/painter/types';
import type { BakedLayerContent } from '@/lib/artwork/bakedLayerSpec';

// The browser context must satisfy the painter's structural context type.
const asRenderContext = (ctx: CanvasRenderingContext2D): RenderContext2D => ctx;

/**
 * Canvases for the isolated groups of one shape, reused paint after paint: a crossword with
 * a pattern has one per tile, and a drag repaints every frame. Within a paint each layer
 * gets its own canvas; `reset` starts the next paint.
 */
export function createLayerPool() {
  const layers: RenderLayer[] = [];
  let used = 0;
  return {
    reset() {
      used = 0;
    },
    /** Gives the canvases' memory back (browsers cap the total canvas area). */
    release() {
      for (const layer of layers) {
        const canvas = layer.image as HTMLCanvasElement;
        canvas.width = 0;
        canvas.height = 0;
      }
      layers.length = 0;
    },
    createLayer(width: number, height: number): RenderLayer {
      let layer = layers[used];
      if (!layer) {
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');
        if (!context) throw new Error('No 2D context');
        layer = { context: asRenderContext(context), image: canvas };
        layers[used] = layer;
      }
      used += 1;
      // Setting the size clears the canvas and resets its context, even at the same size.
      const canvas = layer.image as HTMLCanvasElement;
      canvas.width = width;
      canvas.height = height;
      return layer;
    },
  };
}

/**
 * Baked layer content painted by the painter straight into Konva, stretched over
 * `width × height` at (`x`, `y`): the same drawing the render server makes, at whatever
 * scale the stage or the frame's display cache draws it.
 */
export function BakedContentShape({
  content,
  x = 0,
  y = 0,
  width,
  height,
}: {
  content: BakedLayerContent;
  x?: number;
  y?: number;
  width: number;
  height: number;
}) {
  const { pixelSize } = content.placed;
  const layerPool = useMemo(createLayerPool, []);
  useEffect(() => () => layerPool.release(), [layerPool]);
  const sceneFunc = useCallback(
    (context: Konva.Context) => {
      const ctx = context._context;
      const t = ctx.getTransform();
      layerPool.reset();
      paintPlacedSpec(asRenderContext(ctx), content.placed, {
        assets: { image: (key) => content.assets.get(key) ?? null },
        createLayer: layerPool.createLayer,
        surface: {
          transform: [t.a, t.b, t.c, t.d, t.e, t.f],
          width: ctx.canvas.width,
          height: ctx.canvas.height,
        },
      });
    },
    [content, layerPool],
  );
  return (
    <Shape
      x={x}
      y={y}
      width={pixelSize.width}
      height={pixelSize.height}
      scaleX={width / pixelSize.width}
      scaleY={height / pixelSize.height}
      listening={false}
      sceneFunc={sceneFunc}
    />
  );
}
