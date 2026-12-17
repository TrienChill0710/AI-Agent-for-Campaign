/**
 * The validation boundary between the merchant's `Option form` settings and the
 * preview's DOM — the option-panel counterpart to `button-style-to-css`.
 *
 * Same rules as that file: the output is a `CSSProperties` **object**, never a
 * CSS string, so `url(...)` / `expression(...)` payloads have no vector; an
 * invalid hex falls back to a design token rather than to `undefined`; and the
 * radius is clamped so a pasted value cannot break the preview layout.
 */

import type { CSSProperties } from 'react';
import { CornerRadiusMode } from '@/enums/storefront-settings.enum';
import {
  DEFAULT_STOREFRONT_SETTINGS,
  type StorefrontSettings,
} from '@/types/storefront-settings.types';
import { withOpacity } from './color-with-opacity.util';

/** Six-digit hex with a leading `#`. Shorthand and named colours are rejected. */
const HEX_PATTERN = /^#[0-9A-Fa-f]{6}$/;

/** Bounds a pasted radius to something the panel can still render. */
const CORNER_RADIUS_RANGE = { min: 0, max: 9999 } as const;

function safeColor(value: string, fallback: string): string {
  return HEX_PATTERN.test(value) ? value : fallback;
}

function clamp(value: number, { min, max }: { min: number; max: number }): number {
  /* `NaN` would survive Math.min/max and reach the DOM as an invalid length. */
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

/** Maps a radius preset to its token; `CUSTOM` uses the clamped numeric. */
function resolveRadius(settings: StorefrontSettings): string {
  switch (settings.optionFormCornerRadiusMode) {
    case CornerRadiusMode.SQUARE:
      return 'var(--radius-0)';
    case CornerRadiusMode.ROUNDED:
      return 'var(--radius-8)';
    case CornerRadiusMode.PILL:
      return 'var(--radius-9999)';
    default:
      return `${clamp(settings.optionFormCornerRadius, CORNER_RADIUS_RANGE)}px`;
  }
}

/**
 * Inline style for the preview's personalization panel.
 *
 * Colour handling mirrors `resolveColors` in `PreviewCtaButton`, and for the same
 * reason: the spec defaults both colours to `#FFFFFF`, so applying them
 * unconditionally would paint a white border on a white card and erase the
 * panel's visible edge. A channel still on its default yields to the
 * stylesheet's token; a channel the merchant actually changed wins.
 *
 * Returning `undefined` for an untouched channel — rather than omitting the key —
 * keeps the shape stable for callers spreading this into a wider style object.
 *
 * A channel counts as touched when its colour *or* its alpha has moved, so
 * dropping the opacity of a default-coloured panel still paints — otherwise the
 * merchant's alpha would be silently ignored on an untouched hex.
 */
export function optionFormStyleToCss(settings: StorefrontSettings): CSSProperties {
  const { optionFormBackground, optionFormBorder } = settings.colorOpacity;

  const isBackgroundUntouched =
    settings.optionFormBackgroundColor === DEFAULT_STOREFRONT_SETTINGS.optionFormBackgroundColor &&
    optionFormBackground === 100;
  const isBorderUntouched =
    settings.optionFormBorderColor === DEFAULT_STOREFRONT_SETTINGS.optionFormBorderColor &&
    optionFormBorder === 100;

  return {
    backgroundColor: isBackgroundUntouched
      ? undefined
      : withOpacity(
          safeColor(settings.optionFormBackgroundColor, 'var(--background-common-surface)'),
          optionFormBackground,
        ),
    borderColor: isBorderUntouched
      ? undefined
      : withOpacity(
          safeColor(settings.optionFormBorderColor, 'var(--border-neutral-light)'),
          optionFormBorder,
        ),
    borderRadius: resolveRadius(settings),
  };
}
