'use client';

import { useMemo } from 'react';
import { useMaskBaseAlpha } from '@/hooks/artwork/editor/useMaskBaseAlpha';
import { buildClipFuncFromAlpha, type MaskClipFunc } from '@/lib/artwork/maskClipPath';
import type { SelectableArtworkLayer } from '@makeit-pod/core/artwork/layers/types';

/**
 * US-12H: clipFunc cho mask group — path trace từ alpha của mask base
 * (raster hiển thị), khớp 100% hình. Children render LIVE trong group + clip:
 * không độ trễ bake, hoạt động cả khi đang edit child.
 */
export function useMaskClipFunc(
  base: SelectableArtworkLayer | null,
  boxWidth: number,
  boxHeight: number,
): MaskClipFunc | undefined {
  const alpha = useMaskBaseAlpha(base);
  return useMemo(
    () => (alpha ? (buildClipFuncFromAlpha(alpha, boxWidth, boxHeight) ?? undefined) : undefined),
    [alpha, boxWidth, boxHeight],
  );
}
