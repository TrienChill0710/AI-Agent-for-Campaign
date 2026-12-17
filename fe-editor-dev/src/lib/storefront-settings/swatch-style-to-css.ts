/**
 * The validation boundary between the merchant's `Swatch option` settings and
 * the preview's DOM — the swatch counterpart to `button-style-to-css`.
 *
 * Same rules as that file: the output is a `CSSProperties` **object**, never a
 * CSS string, an invalid hex falls back to a design token, and every numeric is
 * clamped so a pasted value cannot break the preview layout.
 *
 * Shape, footprint **and the selection colour** are derived here. The design
 * labels that colour "Check mark color", but the preview's chips mark their
 * selection with a coloured border rather than a check glyph, so it is bound to
 * that border — the one element the setting can visibly govern today. Revisit
 * if the preview gains a real check mark.
 */

import type { CSSProperties } from 'react';
import { SwatchSize, SwatchType } from '@/enums/storefront-settings.enum';
import { withOpacity } from './color-with-opacity.util';

/**
 * Swatch footprint bounds (design spec §5.2 — 16–64 pixels).
 *
 * Duplicated from `SwatchStylesSection` deliberately: `lib/` must not import
 * from `components/`, and this file is the DOM boundary, so it validates its
 * own input rather than trusting the control that produced it.
 */
const SWATCH_SIZE_RANGE = { min: 16, max: 64 } as const;

/** Six-digit hex with a leading `#`. Shorthand and named colours are rejected. */
const HEX_PATTERN = /^#[0-9A-Fa-f]{6}$/;

/**
 * The selection colour the preview should paint, or `undefined` to leave the
 * stylesheet's token in charge.
 *
 * `#FFFFFF` is the spec default, and a white border on the white form reads as
 * no selection at all — so an untouched colour yields to the token, matching
 * how `optionFormStyleToCss` and `PreviewCtaButton` treat their defaults. A
 * lowered alpha still counts as a deliberate edit.
 */
function resolveSelectionColor(
  selectionColor: string | undefined,
  opacity: number,
): string | undefined {
  if (selectionColor === undefined) return undefined;
  if (!HEX_PATTERN.test(selectionColor)) return undefined;
  if (selectionColor.toUpperCase() === '#FFFFFF' && opacity === 100) return undefined;
  return withOpacity(selectionColor, opacity);
}

function clampSwatchSize(value: number): number {
  /* `NaN` would survive Math.min/max and reach the DOM as an invalid width. */
  if (!Number.isFinite(value)) return SWATCH_SIZE_RANGE.min;
  return Math.min(SWATCH_SIZE_RANGE.max, Math.max(SWATCH_SIZE_RANGE.min, Math.round(value)));
}

/**
 * Corner radius per shape, verbatim from the settings cards' own shape glyphs
 * (`swatch-styles.module.css` — sharp / 100px / 6px).
 *
 * The preview and those glyphs must agree: they are the merchant's before and
 * after of the same choice, so a mismatch reads as a bug in the preview.
 */
const SWATCH_TYPE_RADIUS: Record<SwatchType, string> = {
  [SwatchType.SQUARE]: '0px',
  [SwatchType.CIRCLE]: '100px',
  [SwatchType.ROUND]: '6px',
};

/**
 * Footprint per preset, in pixels. The design names the presets but gives no
 * measurements, so these bracket the 16–64 custom range at even steps and keep
 * `MEDIUM` on the 40px chip the current preview already draws.
 */
const SWATCH_SIZE_PX: Record<Exclude<SwatchSize, typeof SwatchSize.CUSTOM>, number> = {
  [SwatchSize.SMALL]: 28,
  [SwatchSize.MEDIUM]: 40,
  [SwatchSize.LARGE]: 52,
};

/** The chip edge in pixels, with `CUSTOM` clamped to the spec's 16–64 range. */
export function resolveSwatchSizePx(size: SwatchSize, customSize: number): number {
  if (size === SwatchSize.CUSTOM) return clampSwatchSize(customSize);
  return SWATCH_SIZE_PX[size];
}

/**
 * Inline style for one preview swatch chip.
 *
 * `--chip-radius` is exposed as a custom property as well as `borderRadius`, so
 * the hover ring in `inline-personalize-form.module.css` can trace the same
 * shape — a gradient painted through `border-box` needs the radius on the very
 * element that carries the gradient.
 */
export function swatchStyleToCss(
  type: SwatchType,
  size: SwatchSize,
  customSize: number,
  /** `Check mark color`; omit to leave the stylesheet's selection token alone. */
  selectionColor?: string,
  /** That colour's alpha in percent, as stored on the wire. */
  selectionOpacity = 100,
): CSSProperties {
  /* An unknown enum value falls back to the design default rather than to
     `undefined`, which would silently drop the declaration and leave the chip
     on whatever the stylesheet last said. */
  const radius = SWATCH_TYPE_RADIUS[type] ?? SWATCH_TYPE_RADIUS[SwatchType.ROUND];
  const edge = resolveSwatchSizePx(size, customSize);

  return {
    borderRadius: radius,
    width: edge,
    height: edge,
    ['--chip-radius' as string]: radius,
    /* Read by `.chipSelected`. Left `undefined` when the merchant has not
       chosen a colour, so the rule's token fallback applies. */
    ['--chip-selection-color' as string]: resolveSelectionColor(selectionColor, selectionOpacity),
  };
}
