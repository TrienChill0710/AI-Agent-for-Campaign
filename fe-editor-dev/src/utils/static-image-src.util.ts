import type { StaticImageData } from 'next/image';

/**
 * URL of a statically imported image. Next resolves the import to
 * `StaticImageData`, while the test bundler resolves it to a bare path string —
 * this accepts both.
 */
export function staticImageSrc(image: StaticImageData | string): string {
  return typeof image === 'string' ? image : image.src;
}
