const cachedImages = new Map<string, HTMLImageElement>();
const pendingLoads = new Map<string, Promise<HTMLImageElement>>();

export function getCachedMaskImage(src: string): HTMLImageElement | null {
  return cachedImages.get(src) ?? null;
}

/**
 * Loads a mask image once and caches the decoded element so subsequent
 * warp renders can run synchronously (no async gap after a resize commit).
 */
export function loadMaskImageCached(src: string): Promise<HTMLImageElement> {
  const cached = cachedImages.get(src);
  if (cached) return Promise.resolve(cached);

  const pending = pendingLoads.get(src);
  if (pending) return pending;

  const promise = new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new window.Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      pendingLoads.delete(src);
      cachedImages.set(src, img);
      resolve(img);
    };
    img.onerror = () => {
      pendingLoads.delete(src);
      reject(new Error(`Failed to load image: ${src}`));
    };
    img.src = src;
  });
  pendingLoads.set(src, promise);
  return promise;
}
