'use client';

import { useMemo } from 'react';
import { useRasterizedVector } from '@/hooks/artwork/editor/useRasterizedVector';
import { getAlphaFromRaster } from '@/lib/artwork/maskClipPath';
import { isArtworkVectorLayer } from '@makeit-pod/core/artwork/layers/vector/schema';
import type { SelectableArtworkLayer } from '@makeit-pod/core/artwork/layers/types';

const EMPTY_RASTER_INPUT = {
  src: undefined,
  colorMode: 'full' as const,
  width: 0,
  height: 0,
};

/**
 * US-12H: alpha mask của mask base (vector) — lấy từ RASTER CỦA CHÍNH VECTOR
 * (cùng pipeline `useRasterizedVector`/`vectorRasterize` dùng để hiển thị),
 * không parse lại SVG text như clipFunc cũ. Khuôn cắt vì thế pixel-exact với
 * hình đang nhìn thấy (mockup làm giống vậy qua `toAlphaMask`).
 *
 * Trả `null` khi base không phải vector / chưa raster xong / không có src —
 * lúc đó children hiển thị không clip (fail-safe).
 */
export function useMaskBaseAlpha(base: SelectableArtworkLayer | null): HTMLCanvasElement | null {
  const vector = base && isArtworkVectorLayer(base) ? base : null;
  const [raster] = useRasterizedVector(
    vector
      ? {
          src: vector.src,
          colorMode: vector.colorMode,
          fill: vector.fill,
          width: vector.width,
          height: vector.height,
        }
      : EMPTY_RASTER_INPUT,
    1,
  );

  return useMemo(() => {
    if (!vector || !raster) return null;
    // Alpha canvas của shape mask (cached trong maskClipPath) — raster của
    // chính vector base nên khớp 100% hình đang hiển thị.
    return getAlphaFromRaster(raster);
  }, [vector, raster]);
}
