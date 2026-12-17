/**
 * Allowlist of URL schemes permitted for image sources rendered onto canvas.
 *
 * - `http:` / `https:` — remote images from the API/CDN.
 * - `data:image/` — inline image data URIs. (`data:image/svg+xml` is allowed
 *   so SVG masks/designs render; canvas readback safety is enforced separately
 *   in `MaskOverlay.toAlphaMask`, which guards `getImageData` against tainted
 *   canvases.)
 *
 * Any other scheme (`javascript:`, `file:`, `blob:` from an unexpected source,
 * relative URLs, etc.) is rejected and replaced with `undefined` so it can
 * never reach `useImage(src)` / `<Image src=…>` / `img.src =`.
 */
const IMAGE_SRC_PATTERN = /^(?:https?:|data:image\/)/i;

/**
 * Validate that a string is a safe image URL. Returns the URL when it matches
 * the `http(s):` or `data:image/` allowlist, otherwise `undefined`. `null`/empty
 * pass through as `undefined` so callers that treat absence as "no design
 * image" keep working.
 */
export function sanitizeImageUrl(src: string | null | undefined): string | undefined {
  if (!src) return undefined;
  return IMAGE_SRC_PATTERN.test(src) ? src : undefined;
}
