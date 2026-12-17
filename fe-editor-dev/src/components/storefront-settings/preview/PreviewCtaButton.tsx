'use client';

import type { CSSProperties, ReactNode } from 'react';
import { BorderWidthMode } from '@/enums/storefront-settings.enum';
import {
  buttonStyleToCss,
  resolveButtonRadius,
} from '@/lib/storefront-settings/button-style-to-css';
import styles from '@/styles/storefront-settings/preview-product.module.css';
import {
  type ButtonColorOpacity,
  type ButtonStyle,
  DEFAULT_BUTTON_COLOR_OPACITY,
  DEFAULT_BUTTON_STYLE,
} from '@/types/storefront-settings.types';

export type PreviewCtaVariant = 'primary' | 'outline';

export interface PreviewCtaButtonProps {
  label: string;
  /** When supplied, its validated CSS overrides the variant's token styling. */
  style?: ButtonStyle;
  /** This device's colour alphas, applied to `style`'s colours. */
  opacities?: ButtonColorOpacity;
  variant?: PreviewCtaVariant;
  icon?: ReactNode;
  onPress?: () => void;
  /** Id of the shared "demonstration only" note, for `aria-describedby`. */
  describedBy?: string;
  /**
   * Outlines this CTA while the settings section that styles it is hovered, so
   * the merchant can see which button those controls affect.
   */
  isHighlighted?: boolean;
}

/**
 * One storefront call-to-action inside the preview.
 *
 * The only place a merchant-authored `ButtonStyle` becomes an inline style, and
 * it goes through `buttonStyleToCss` first — a `CSSProperties` object, never a
 * CSS string. Without a `style` the button falls back to token classes so it
 * still looks deliberate; see `resolveColors` for the per-channel fallback
 * that keeps an untouched style from painting itself invisible.
 */
/**
 * Applies a merchant's colours only once they have actually been chosen.
 *
 * The spec's `ButtonStyle` defaults every colour to `#FFFFFF`, which would
 * paint a white label on a white fill — an invisible button. Dropping all
 * three colours outright would instead mean a merchant's colour edits never
 * reach the preview, so each is compared against the default individually:
 * an untouched channel yields to the variant's tokens, a changed one wins.
 *
 * Border colour additionally needs a visible border to show at all, so it is
 * only meaningful while the style draws one.
 *
 * A lowered alpha counts as "chosen" on its own: the merchant edited that
 * channel, so it must reach the preview even while the hex sits on its default.
 */
function resolveColors(
  style: ButtonStyle,
  opacities: ButtonColorOpacity,
  css: CSSProperties,
): CSSProperties {
  const resolved = { ...css };

  if (
    style.backgroundColor === DEFAULT_BUTTON_STYLE.backgroundColor &&
    opacities.background === 100
  ) {
    delete resolved.backgroundColor;
  }
  if (style.textColor === DEFAULT_BUTTON_STYLE.textColor && opacities.text === 100) {
    delete resolved.color;
  }
  if (
    (style.borderColor === DEFAULT_BUTTON_STYLE.borderColor && opacities.border === 100) ||
    style.borderWidthMode === BorderWidthMode.NONE
  ) {
    delete resolved.borderColor;
  }

  return resolved;
}

export default function PreviewCtaButton({
  label,
  style,
  opacities = DEFAULT_BUTTON_COLOR_OPACITY,
  variant = 'outline',
  icon,
  onPress,
  describedBy,
  isHighlighted = false,
}: PreviewCtaButtonProps) {
  /* The ring lives on a wrapper, not the button: a merchant `ButtonStyle`
     becomes an inline `background`, which would replace the gradient outright.

     The wrapper is always rendered and only its class changes. Rendering it
     conditionally would remount the button on every hover — React would
     discard the node, dropping focus and any in-flight interaction. */
  return (
    <span
      className={isHighlighted ? styles.ctaHighlighted : styles.ctaFrame}
      /* The ring must follow the button's chosen corner radius, so a Pill
         button gets a pill-shaped ring rather than the default 12px. Sits 2px
         outside the button, so it needs that much more radius for the two
         curves to stay concentric — `calc` on the shared resolver keeps the
         mapping in one place. Styleless CTAs (`Add to cart`) keep the class
         default. */
      style={
        style
          ? ({
              '--cta-ring-radius': `calc(${resolveButtonRadius(style)} + 2px)`,
            } as CSSProperties)
          : undefined
      }
    >
      <button
        type='button'
        className={[styles.cta, styles[`cta${variant === 'primary' ? 'Primary' : 'Outline'}`]]
          .filter(Boolean)
          .join(' ')}
        style={
          style ? resolveColors(style, opacities, buttonStyleToCss(style, opacities)) : undefined
        }
        onClick={onPress}
        aria-describedby={describedBy}
        data-testid={`preview-cta-${variant}`}
        data-highlighted={isHighlighted ? 'true' : undefined}
      >
        {icon && (
          <span className={styles.ctaIcon} aria-hidden>
            {icon}
          </span>
        )}
        {label}
      </button>
    </span>
  );
}
