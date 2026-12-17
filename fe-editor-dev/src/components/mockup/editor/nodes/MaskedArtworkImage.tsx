'use client';

import { useEffect, useState } from 'react';
import { Image as KonvaImage } from 'react-konva';
import type { ArtworkFillMode, ArtworkPlacement } from '@makeit-pod/core/shared/geometry/fit';
import type { MaskData } from '@makeit-pod/core/mockup/model/mockup';
import { layoutPrintAreaDesignImageInScaledGroup } from '@makeit-pod/core/placement/printAreaArtworkRect';
import { toAlphaMask } from './MaskOverlay';

interface MaskedArtworkImageProps {
  designImg: HTMLImageElement;
  masks: MaskData[];
  width: number;
  height: number;
  scaleX: number;
  scaleY: number;
  fillMode: ArtworkFillMode;
  placement: ArtworkPlacement;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new window.Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load image: ${src}`));
    img.src = src;
  });
}

// Module-level cache of decoded+alpha-masked mask images keyed by mask src.
// Avoids re-decoding and re-running the per-pixel toAlphaMask scan on every
// canvas re-composition when only unrelated deps (width/scale/etc.) change.
// Bounded by a byte budget (not entry count) to avoid unbounded memory growth
// across many mockups over a session: a 1024x1024x4bpp canvas is ~4MB, so the
// budget holds roughly 16 full-size masks.
const MASK_CACHE_BUDGET_BYTES = 64 * 1024 * 1024;
const maskImageCache = new Map<
  string,
  { value: HTMLCanvasElement | HTMLImageElement; bytes: number }
>();

function estimateImageBytes(img: HTMLCanvasElement | HTMLImageElement): number {
  if (img instanceof HTMLCanvasElement) {
    return img.width * img.height * 4;
  }
  return Math.max(1, img.naturalWidth) * Math.max(1, img.naturalHeight) * 4;
}

function evictUntilWithinBudget(budget: number) {
  let total = 0;
  for (const entry of maskImageCache.values()) {
    total += entry.bytes;
  }
  while (total > budget) {
    const oldestKey = maskImageCache.keys().next().value;
    if (oldestKey === undefined) break;
    const evicted = maskImageCache.get(oldestKey);
    maskImageCache.delete(oldestKey);
    if (evicted) total -= evicted.bytes;
  }
}

async function getMaskImage(src: string): Promise<HTMLCanvasElement | HTMLImageElement> {
  const cached = maskImageCache.get(src);
  if (cached) {
    // Refresh recency for a simple LRU eviction.
    maskImageCache.delete(src);
    maskImageCache.set(src, cached);
    return cached.value;
  }
  const raw = await loadImage(src);
  const masked = toAlphaMask(raw) ?? raw;
  const entry = { value: masked, bytes: estimateImageBytes(masked) };
  maskImageCache.set(src, entry);
  evictUntilWithinBudget(MASK_CACHE_BUDGET_BYTES);
  return masked;
}

export function MaskedArtworkImage({
  designImg,
  masks,
  width,
  height,
  scaleX,
  scaleY,
  fillMode,
  placement,
}: MaskedArtworkImageProps) {
  const [composedImage, setComposedImage] = useState<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let cancelled = false;

    const render = async () => {
      if (!masks.length) {
        setComposedImage(null);
        return;
      }

      const pixelRatio = Math.max(1, window.devicePixelRatio || 1);
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(width * pixelRatio));
      canvas.height = Math.max(1, Math.round(height * pixelRatio));

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        setComposedImage(null);
        return;
      }

      ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const layout = layoutPrintAreaDesignImageInScaledGroup(
        width,
        height,
        scaleX,
        scaleY,
        designImg.naturalWidth,
        designImg.naturalHeight,
        fillMode,
        placement,
      );

      ctx.drawImage(designImg, layout.x, layout.y, layout.width, layout.height);

      const maskImages = await Promise.all(masks.map(async (mask) => getMaskImage(mask.src)));

      if (cancelled) return;

      ctx.globalCompositeOperation = 'destination-in';
      for (const maskImage of maskImages) {
        ctx.drawImage(maskImage, 0, 0, width, height);
      }
      ctx.globalCompositeOperation = 'source-over';

      setComposedImage(canvas);
    };

    void render();

    return () => {
      cancelled = true;
    };
  }, [designImg, fillMode, height, masks, placement, scaleX, scaleY, width]);

  if (!composedImage) return null;

  return (
    <KonvaImage image={composedImage} x={0} y={0} width={width} height={height} listening={false} />
  );
}
