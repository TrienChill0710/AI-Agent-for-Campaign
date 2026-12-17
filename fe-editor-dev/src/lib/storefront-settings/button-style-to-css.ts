/**
 * The single validation boundary between user-authored button styling and the
 * DOM (design spec §1a, plan decision 10).
 *
 * Everything a merchant types into a colour field or size control passes
 * through here before it can reach a `style` attribute. The output is a
 * `CSSProperties` **object**, never a CSS string — React assigns it property by
 * property, so `url(...)` / `expression(...)` payloads have no vector.
 *
 * Rules:
 *   - a hex that fails validation falls back to a design token, never to
 *     `undefined` (which would silently drop the declaration)
 *   - every numeric is clamped, so a `0` or a pasted `99999` cannot break the
 *     preview layout
 *   - a radius **preset** always wins over a stale custom value
 */

import type { CSSProperties } from 'react';
import { BorderWidthMode, CornerRadiusMode } from '@/enums/storefront-settings.enum';
import {
  type ButtonColorOpacity,
  DEFAULT_BUTTON_COLOR_OPACITY,
  type ButtonStyle,
} from '@/types/storefront-settings.types';
import { withOpacity } from './color-with-opacity.util';

/** Six-digit hex with a leading `#`. Shorthand and named colours are rejected. */
const HEX_PATTERN = /^#[0-9A-Fa-f]{6}$/;

/** Spec §5.3: border width slider runs 1–8. */
const BORDER_WIDTH_RANGE = { min: 0, max: 8 } as const;
/** Radius has no spec slider; this bounds a pasted value to something sane. */
const CORNER_RADIUS_RANGE = { min: 0, max: 9999 } as const;
/** Keeps a preview button legible at either extreme. */
const FONT_SIZE_RANGE = { min: 8, max: 72 } as const;

export function isValidHex(value: string): boolean {
  return HEX_PATTERN.test(value);
}

/** Returns `value` when it is a valid hex, else the supplied token fallback. */
function safeColor(value: string, fallback: string): string {
  return isValidHex(value) ? value : fallback;
}

function clamp(value: number, { min, max }: { min: number; max: number }): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

/**
 * Maps a radius preset to its token; `CUSTOM` uses the clamped numeric.
 *
 * Exported so the hover highlight can trace a button at its own radius — the
 * ring is painted on a wrapper, and a second copy of this mapping there would
 * drift from the button it outlines.
 */
export function resolveButtonRadius(style: ButtonStyle): string {
  switch (style.cornerRadiusMode) {
    case CornerRadiusMode.SQUARE:
      return 'var(--radius-0)';
    case CornerRadiusMode.ROUNDED:
      return 'var(--radius-8)';
    case CornerRadiusMode.PILL:
      return 'var(--radius-9999)';
    default:
      return `${clamp(style.cornerRadius, CORNER_RADIUS_RANGE)}px`;
  }
}

/** `NONE` means no border at all, regardless of the stored width. */
function resolveBorderWidth(style: ButtonStyle): number {
  if (style.borderWidthMode === BorderWidthMode.NONE) return 0;
  return clamp(style.borderWidth, BORDER_WIDTH_RANGE);
}

/**
 * Converts a `ButtonStyle` into inline CSS for one preview button.
 *
 * Only ever applied inside the preview pane subtree — see the containment rule.
 *
 * `opacities` are the device's stored colour alphas. They default to fully
 * opaque so a caller with no alpha to apply (and the existing unit tests) get
 * exactly the previous output.
 */
export function buttonStyleToCss(
  style: ButtonStyle,
  opacities: ButtonColorOpacity = DEFAULT_BUTTON_COLOR_OPACITY,
): CSSProperties {
  return {
    backgroundColor: withOpacity(
      safeColor(style.backgroundColor, 'var(--background-common-surface)'),
      opacities.background,
    ),
    borderColor: withOpacity(
      safeColor(style.borderColor, 'var(--border-neutral-light)'),
      opacities.border,
    ),
    borderStyle: 'solid',
    borderWidth: `${resolveBorderWidth(style)}px`,
    borderRadius: resolveButtonRadius(style),
    color: withOpacity(safeColor(style.textColor, 'var(--content-neutral-strong)'), opacities.text),
    fontSize: `${clamp(style.fontSize, FONT_SIZE_RANGE)}px`,
  };
}
