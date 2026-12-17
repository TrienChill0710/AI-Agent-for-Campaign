/**
 * Convert an opaque image (or canvas) into an alpha mask — shared giữa mockup
 * editor (`MaskOverlay`/`MaskedArtworkImage`) và artwork editor (mask group).
 * White/near-white pixels → transparent, darker pixels → opaque.
 * Sources that already have meaningful alpha are returned as-is (`null`), kêu
 * gọi chỗ dùng fallback về chính source đó.
 */
function sourceDimensions(source: HTMLImageElement | HTMLCanvasElement): {
  w: number;
  h: number;
} {
  if (source instanceof HTMLCanvasElement) {
    return { w: source.width, h: source.height };
  }
  return { w: source.naturalWidth, h: source.naturalHeight };
}

export function toAlphaMask(img: HTMLImageElement | HTMLCanvasElement): HTMLCanvasElement | null {
  const { w, h } = sourceDimensions(img);
  if (w === 0 || h === 0) return null;

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.drawImage(img, 0, 0, w, h);
  let imageData: ImageData;
  try {
    imageData = ctx.getImageData(0, 0, w, h);
  } catch {
    // SecurityError: tainted canvas (CORS not echoed). Fall back to raw image.
    return null;
  }
  const data = imageData.data;

  // Check if image already has meaningful alpha (not all 255)
  let hasAlpha = false;
  for (let i = 3; i < data.length; i += 4) {
    if (data[i] < 250) {
      hasAlpha = true;
      break;
    }
  }

  if (hasAlpha) return null; // Already has alpha — use original image

  // Threshold: near-white background → transparent, everything else → fully opaque
  const THRESHOLD = 240;
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    if (r >= THRESHOLD && g >= THRESHOLD && b >= THRESHOLD) {
      data[i + 3] = 0; // background → transparent
    }
    // else: keep alpha 255 (fully opaque) — subject pixels stay as-is
  }

  ctx.putImageData(imageData, 0, 0);
  return canvas;
}
