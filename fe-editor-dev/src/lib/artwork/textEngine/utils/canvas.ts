const MAX_EFFECT_SCALE = 8;
const MAX_EFFECT_CANVAS_DIM = 8192;

export function getEffectScale(zoom = 1): number {
  const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
  return Math.min(MAX_EFFECT_SCALE, Math.max(2, Math.ceil(dpr * Math.max(1, zoom))));
}

export function clampEffectScale(
  scale: number,
  logicalWidth: number,
  logicalHeight: number,
): number {
  const maxByDim = Math.floor(MAX_EFFECT_CANVAS_DIM / Math.max(1, logicalWidth, logicalHeight));
  return Math.max(1, Math.min(scale, maxByDim));
}

export function createCanvas(width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.ceil(width));
  canvas.height = Math.max(1, Math.ceil(height));
  return canvas;
}

export function getCanvasContext(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const context = canvas.getContext('2d');
  if (!context) {
    throw new Error('Unable to create 2D rendering context.');
  }
  return context;
}

export function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Failed to load image: ${src}`));
    image.src = src;
  });
}
