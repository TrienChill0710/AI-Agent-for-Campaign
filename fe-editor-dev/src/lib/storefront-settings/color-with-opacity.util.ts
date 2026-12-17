/**
 * Applies a wire opacity to a hex colour, for the preview's DOM.
 *
 * Shared by the three `*-to-css` boundary files so the alpha rule is expressed
 * once. Like them, it returns a value only ever assigned to a `CSSProperties`
 * property — never concatenated into a CSS string.
 *
 * `#RRGGBB` + alpha becomes `#RRGGBBAA` rather than `rgba(...)`: it keeps the
 * output a single opaque token that the existing hex validation already covers,
 * so a malformed input cannot smuggle in extra declarations.
 */

/** Six-digit hex with a leading `#`. Shorthand and named colours are rejected. */
const HEX_PATTERN = /^#[0-9A-Fa-f]{6}$/;

/** Wire range for a colour alpha, in percent. */
const OPACITY_MIN = 0;
const OPACITY_MAX = 100;

/**
 * Returns `hex` with `opacity` (0–100 percent) baked into an alpha channel.
 *
 * Guards, in order:
 * - a hex that fails validation is returned untouched, so the caller's own
 *   fallback-to-token logic still decides what happens to it
 * - a non-finite opacity is treated as fully opaque, never as transparent —
 *   dropping a colour to invisible on bad data is the worse failure
 * - a fully opaque value returns the bare `#RRGGBB`, keeping the common case
 *   byte-identical to what the preview rendered before alpha existed
 *
 * `0` is honoured (`#RRGGBB00`) rather than coerced away: a merchant who sets
 * an alpha to zero means it.
 */
export function withOpacity(hex: string, opacity: number): string {
  if (!HEX_PATTERN.test(hex)) return hex;
  if (!Number.isFinite(opacity)) return hex;

  const percent = Math.min(OPACITY_MAX, Math.max(OPACITY_MIN, opacity));
  if (percent >= OPACITY_MAX) return hex;

  const alpha = Math.round((percent / OPACITY_MAX) * 255)
    .toString(16)
    .padStart(2, '0')
    .toUpperCase();

  return `${hex}${alpha}`;
}
