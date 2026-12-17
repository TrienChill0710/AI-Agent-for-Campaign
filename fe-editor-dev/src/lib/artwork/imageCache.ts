const cache = new Map<string, HTMLImageElement>();
const pending = new Map<string, Promise<HTMLImageElement>>();

export function getCachedImage(src: string): HTMLImageElement | undefined {
  return cache.get(src);
}

export function loadImage(src: string, crossOrigin?: string): Promise<HTMLImageElement> {
  const cached = cache.get(src);
  if (cached) return Promise.resolve(cached);

  const existing = pending.get(src);
  if (existing) return existing;

  const promise = new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = crossOrigin ?? 'anonymous';
    img.onload = () => {
      cache.set(src, img);
      pending.delete(src);
      resolve(img);
    };
    img.onerror = () => {
      pending.delete(src);
      reject(new Error(`Failed to load image: ${src}`));
    };
    img.src = src;
  });

  pending.set(src, promise);
  return promise;
}

const isSessionUrl = (src: string) => src.startsWith('data:') || src.startsWith('blob:');

function loadImageUncached(src: string, crossOrigin?: string): Promise<HTMLImageElement> {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = crossOrigin ?? 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to load image'));
    img.src = src;
  });
}

export const loadImageKeepingRemoteOnly = (src: string): Promise<HTMLImageElement> =>
  isSessionUrl(src) ? loadImageUncached(src) : loadImage(src);

export function preloadImage(src: string, crossOrigin?: string): void {
  if (!src || cache.has(src) || pending.has(src)) return;
  loadImage(src, crossOrigin).catch(() => {});
}

export type ImageSize = { width: number; height: number };

export function imageSizeOf(image: HTMLImageElement | undefined): ImageSize | null {
  return image && image.naturalWidth > 0 && image.naturalHeight > 0
    ? { width: image.naturalWidth, height: image.naturalHeight }
    : null;
}

export function loadImageSize(src: string): Promise<ImageSize | null> {
  return loadImage(src)
    .then(imageSizeOf)
    .catch(() => null);
}
