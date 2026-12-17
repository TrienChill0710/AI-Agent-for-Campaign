/**
 * Strip the Shopify suffix and any protocol from a shop domain, leaving the
 * store's own name: `happy-art.myshopify.com` → `happy-art`.
 */
export function getShopName(shopDomain?: string | null): string {
  if (!shopDomain) return '';

  // Order matters: the path goes first so the `.myshopify.com` anchor can still
  // match at the end of the string.
  return shopDomain
    .trim()
    .replace(/^https?:\/\//, '')
    .replace(/\/.*$/, '')
    .replace(/\.myshopify\.com$/i, '');
}

/**
 * Initials for the account avatar.
 *
 * The API exposes no personal name — `shopDomain` is the only identity field
 * available — so the store name stands in: its first two words give two
 * letters (`happy-art` → `HA`), a single word gives its first two characters
 * (`makeit` → `MA`).
 */
export function getUserInitials(shopDomain?: string | null): string {
  const words = getShopName(shopDomain)
    .split(/[-_.\s]+/)
    .filter(Boolean);

  if (words.length === 0) return '';

  const initials = words.length === 1 ? words[0].slice(0, 2) : words[0][0] + words[1][0];

  return initials.toUpperCase();
}
