'use client';

import type React from 'react';
import { useEffect, useMemo, useRef } from 'react';
import { paintPlacedSpec } from '@makeit-pod/core/painter/paintPlacedSpec';
import type { RenderContext2D } from '@makeit-pod/core/painter/types';
import type { ArtworkStarMapLayer } from '@makeit-pod/core/artwork/layers/starmap/schema';
import { createLayerPool } from '@/components/artwork/editor/layers/shared/BakedContentShape';
import { useStarMapContent } from '@/components/artwork/editor/layers/starmap/useStarMapContent';

export default function StarMapPreviewImage({
  layer,
  size,
}: {
  layer: ArtworkStarMapLayer;
  size: number;
}): React.ReactElement {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const content = useStarMapContent(layer);
  const layerPool = useMemo(createLayerPool, []);
  useEffect(() => () => layerPool.release(), [layerPool]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const pixels = Math.round(size * (window.devicePixelRatio || 1));
    if (canvas.width !== pixels || canvas.height !== pixels) {
      canvas.width = pixels;
      canvas.height = pixels;
    }
    ctx.resetTransform();
    ctx.clearRect(0, 0, pixels, pixels);
    if (!content) return;
    const { pixelSize } = content.placed;
    const transform = [pixels / pixelSize.width, 0, 0, pixels / pixelSize.height, 0, 0] as const;
    ctx.setTransform(...transform);
    layerPool.reset();
    paintPlacedSpec(ctx as RenderContext2D, content.placed, {
      assets: { image: (key) => content.assets.get(key) ?? null },
      createLayer: layerPool.createLayer,
      surface: { transform: [...transform], width: pixels, height: pixels },
    });
  }, [content, size, layerPool]);

  return (
    <canvas
      ref={canvasRef}
      role='img'
      aria-label='Star map preview'
      style={{ width: size, height: size }}
    />
  );
}
