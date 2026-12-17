'use client';

import { useCallback } from 'react';
import { Image as KonvaImage, Rect } from 'react-konva';
import { useBakedContentBitmap } from '@/hooks/artwork/editor/useBakedContentBitmap';
import type { BakedLayerContent } from '@/lib/artwork/bakedLayerSpec';

/**
 * The `ArtworkLayerFrame` children for baked content drawn contain-fit and centred in the
 * layer box (plus a transparent hit rect over the whole box). Resizing scales the bitmap;
 * it never re-bakes.
 */
export function useContainFitContentRenderer(
  content: BakedLayerContent | null,
  layerWidth: number,
  layerHeight: number,
  zoom: number | undefined,
) {
  const contentWidth = content?.placed.pixelSize.width ?? 1;
  const contentHeight = content?.placed.pixelSize.height ?? 1;
  const fit = Math.min(layerWidth / contentWidth, layerHeight / contentHeight);
  const bitmap = useBakedContentBitmap(content, contentWidth * fit, zoom);

  return useCallback(
    (bounds: { width: number; height: number }) => {
      const scale = Math.min(bounds.width / contentWidth, bounds.height / contentHeight);
      const w = contentWidth * scale;
      const h = contentHeight * scale;
      return (
        <>
          <Rect width={bounds.width} height={bounds.height} fill='rgba(0,0,0,0)' />
          {bitmap && (
            <KonvaImage
              image={bitmap}
              x={(bounds.width - w) / 2}
              y={(bounds.height - h) / 2}
              width={w}
              height={h}
              listening={false}
              perfectDrawEnabled={false}
            />
          )}
        </>
      );
    },
    [bitmap, contentWidth, contentHeight],
  );
}
