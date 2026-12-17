'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  getRasterizedVector,
  rasterizeVector,
  resolveVectorRasterSize,
  type VectorRasterRequest,
} from '@/lib/artwork/vectorRasterize';
import type { ArtworkVectorLayer } from '@makeit-pod/core/artwork/layers/vector/schema';

type VectorRasterStatus = 'idle' | 'loading' | 'loaded' | 'failed';

type VectorRasterResult = {
  request: VectorRasterRequest;
  canvas?: HTMLCanvasElement;
};

export function useRasterizedVector(
  layer: Pick<ArtworkVectorLayer, 'src' | 'colorMode' | 'fill' | 'width' | 'height'>,
  zoom = 1,
): [HTMLCanvasElement | undefined, VectorRasterStatus] {
  const { src, colorMode, fill, width, height } = layer;
  const fillHex = colorMode === 'single' ? fill?.hex : undefined;
  const fillAlpha = colorMode === 'single' ? fill?.alpha : undefined;

  const request = useMemo<VectorRasterRequest | null>(() => {
    if (!src) return null;
    const { pixelWidth, pixelHeight } = resolveVectorRasterSize(width, height, zoom);
    return {
      src,
      colorMode,
      fill: fillHex ? { hex: fillHex, alpha: fillAlpha } : undefined,
      pixelWidth,
      pixelHeight,
    };
  }, [src, colorMode, fillHex, fillAlpha, width, height, zoom]);

  const [result, setResult] = useState<VectorRasterResult | null>(null);
  const cached = request ? getRasterizedVector(request) : undefined;

  useEffect(() => {
    if (!request || getRasterizedVector(request)) return;
    let cancelled = false;
    rasterizeVector(request).then(
      (canvas) => {
        if (!cancelled) setResult({ request, canvas });
      },
      () => {
        if (!cancelled) setResult({ request });
      },
    );
    return () => {
      cancelled = true;
    };
  }, [request]);

  if (!request) return [undefined, 'idle'];
  if (cached) return [cached, 'loaded'];
  if (result?.request === request) return [result.canvas, result.canvas ? 'loaded' : 'failed'];
  return [result?.canvas, 'loading'];
}
