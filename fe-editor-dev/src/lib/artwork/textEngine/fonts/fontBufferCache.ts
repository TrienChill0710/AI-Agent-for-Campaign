const bufferCache = new Map<string, Promise<ArrayBuffer>>();

export function loadFontBuffer(url: string): Promise<ArrayBuffer> {
  const cached = bufferCache.get(url);
  if (cached) return cached;

  const next: Promise<ArrayBuffer> = fetch(url)
    .then((response) => {
      if (!response.ok) throw new Error(`Unable to load font asset: ${url}`);
      return response.arrayBuffer();
    })
    .catch((error) => {
      if (bufferCache.get(url) === next) bufferCache.delete(url);
      throw error;
    });

  bufferCache.set(url, next);
  return next;
}

export function primeFontBuffer(url: string, buffer: ArrayBuffer): void {
  bufferCache.set(url, Promise.resolve(buffer));
}

export function forgetFontBuffer(url: string): void {
  bufferCache.delete(url);
}
