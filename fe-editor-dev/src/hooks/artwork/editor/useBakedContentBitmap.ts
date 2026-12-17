'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { BakedLayerContent } from '@/lib/artwork/bakedLayerSpec';
import { computeDisplayCachePixelRatio } from '@/lib/artwork/displayCachePolicy';
import { rasteriseBakedContent } from '@/lib/artwork/rasteriseBakedContent';

const MAX_BITMAP_RATIO = 2.5;
const MIN_BITMAP_RATIO = 0.25;
const RESOLUTION_DEBOUNCE_MS = 150;

/** Bitmap pixels per baked unit, in √2 steps so zoom/resize jitter reuses the bitmap. */
function bitmapRatio(displayWidth: number, unitWidth: number, zoom: number | undefined): number {
  const dpr = typeof window === 'undefined' ? 1 : window.devicePixelRatio || 1;
  const wanted = (computeDisplayCachePixelRatio(zoom, dpr) * displayWidth) / unitWidth;
  const stepped = Math.SQRT2 ** Math.ceil(Math.log(Math.max(wanted, 1e-3)) / Math.log(Math.SQRT2));
  return Math.min(MAX_BITMAP_RATIO, Math.max(MIN_BITMAP_RATIO, stepped));
}

/** Never throws: a canvas the browser refuses (memory, no 2D context) just keeps the previous bitmap. */
function rasterise(content: BakedLayerContent, ratio: number): HTMLCanvasElement | null {
  try {
    return paintBitmap(content, ratio);
  } catch (error) {
    console.error('Baked layer rasterise failed', error);
    return null;
  }
}

function paintBitmap(content: BakedLayerContent, ratio: number): HTMLCanvasElement | null {
  const { pixelSize } = content.placed;
  const width = Math.max(1, Math.round(pixelSize.width * ratio));
  const height = Math.max(1, Math.round(pixelSize.height * ratio));
  return rasteriseBakedContent(content, width, height);
}

/**
 * Paints baked layer content once into a bitmap at on-screen resolution so pan / drag /
 * resize only scale it (QR code, Word Search, Word Cloud via `useContainFitContentRenderer`;
 * runtime plugin layers).
 * Call it from the canvas item, not a child of `ArtworkLayerFrame`, so the frame re-renders
 * after the new bitmap arrives.
 */
export function useBakedContentBitmap(
  content: BakedLayerContent | null,
  displayWidth: number,
  zoom: number | undefined,
): HTMLCanvasElement | null {
  const unitWidth = content?.placed.pixelSize.width ?? 1;
  const ratio = bitmapRatio(displayWidth, unitWidth, zoom);
  const ratioRef = useRef(ratio);
  ratioRef.current = ratio;
  const [bitmap, setBitmap] = useState<{ canvas: HTMLCanvasElement; ratio: number } | null>(null);

  // Before paint, so a content swap never shows a blank frame. Content is null only when the
  // baker omitted the layer (QR too long, runtime plugin failed / omitted), never while a new
  // bake runs: drop the old bitmap then, or the canvas shows what the export will not print.
  useLayoutEffect(() => {
    if (!content) {
      setBitmap(null);
      return;
    }
    const canvas = rasterise(content, ratioRef.current);
    if (canvas) setBitmap({ canvas, ratio: ratioRef.current });
  }, [content]);

  useEffect(() => {
    if (!content || !bitmap || bitmap.ratio === ratio) return;
    const timer = setTimeout(() => {
      const canvas = rasterise(content, ratio);
      if (canvas) setBitmap({ canvas, ratio });
    }, RESOLUTION_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [bitmap, content, ratio]);

  useEffect(() => {
    if (!bitmap) return;
    const { canvas } = bitmap;
    return () => {
      canvas.width = 0;
      canvas.height = 0;
    };
  }, [bitmap]);

  return bitmap?.canvas ?? null;
}
