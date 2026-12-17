/**
 * Storefront Settings — `ButtonStyle` ⇄ `ApiButtonStyle`.
 *
 * Split out of the main mapper because the same six-field translation runs four
 * times — Share and Personalized, each for `desktop` and `mobile` — and
 * inlining it would duplicate the field table.
 *
 * The API nests colours as `{hex, opacity}` while the editor stores a bare hex,
 * so opacity is passed in and returned separately — see `ButtonColorOpacity`,
 * which the editor also holds per device.
 */

import type {
  ApiButtonStyle,
  ApiColor,
  ApiPersonalizedButtonStyle,
} from '@/types/storefront-settings-api.types';
import {
  type ButtonColorOpacity,
  type ButtonStyle,
  DEFAULT_BUTTON_STYLE,
  DEFAULT_PERSONALIZED_BUTTON_STYLE,
  type PersonalizedButtonStyle,
} from '@/types/storefront-settings.types';

/**
 * `GET /defaults` returns `personalizedButton: { desktop: {}, mobile: {} }` —
 * empty objects, not populated styles. So every field is read defensively and
 * falls back to the editor's own default rather than trusting the shape.
 */
function hexOf(color: ApiColor | undefined, fallback: string): string {
  return color?.hex ?? fallback;
}

function opacityOf(color: ApiColor | undefined): number {
  return color?.opacity ?? 100;
}

/** Wire → editor. Tolerates a partial or empty `api` object. */
export function apiToButtonStyle(api: ApiButtonStyle | undefined): ButtonStyle {
  return {
    backgroundColor: hexOf(api?.backgroundColor, DEFAULT_BUTTON_STYLE.backgroundColor),
    borderColor: hexOf(api?.borderColor, DEFAULT_BUTTON_STYLE.borderColor),
    borderWidthMode: api?.borderWidth?.type ?? DEFAULT_BUTTON_STYLE.borderWidthMode,
    borderWidth: api?.borderWidth?.customSize ?? DEFAULT_BUTTON_STYLE.borderWidth,
    cornerRadiusMode: api?.cornerRadius?.type ?? DEFAULT_BUTTON_STYLE.cornerRadiusMode,
    cornerRadius: api?.cornerRadius?.customSize ?? DEFAULT_BUTTON_STYLE.cornerRadius,
    fontSize: api?.fontSize ?? DEFAULT_BUTTON_STYLE.fontSize,
    textColor: hexOf(api?.textColor, DEFAULT_BUTTON_STYLE.textColor),
  };
}

/** The three alphas of one wire button, for storage in the per-device record. */
export function apiToButtonOpacities(api: ApiButtonStyle | undefined): ButtonColorOpacity {
  return {
    background: opacityOf(api?.backgroundColor),
    border: opacityOf(api?.borderColor),
    text: opacityOf(api?.textColor),
  };
}

/** Editor → wire. `opacities` come from this device's own opacity record. */
export function buttonStyleToApi(
  style: ButtonStyle,
  opacities: ButtonColorOpacity,
): ApiButtonStyle {
  return {
    backgroundColor: { hex: style.backgroundColor, opacity: opacities.background },
    borderColor: { hex: style.borderColor, opacity: opacities.border },
    borderWidth: { type: style.borderWidthMode, customSize: style.borderWidth },
    cornerRadius: { type: style.cornerRadiusMode, customSize: style.cornerRadius },
    textColor: { hex: style.textColor, opacity: opacities.text },
    fontSize: style.fontSize,
  };
}

/**
 * Wire → editor for the Personalize CTA, whose label the API nests inside the
 * per-device style record.
 */
export function apiToPersonalizedButtonStyle(
  api: ApiPersonalizedButtonStyle | undefined,
): PersonalizedButtonStyle {
  return {
    ...apiToButtonStyle(api),
    text: api?.text ?? DEFAULT_PERSONALIZED_BUTTON_STYLE.text,
  };
}

/** Editor → wire for the Personalize CTA. */
export function personalizedButtonStyleToApi(
  style: PersonalizedButtonStyle,
  opacities: ButtonColorOpacity,
): ApiPersonalizedButtonStyle {
  return { ...buttonStyleToApi(style, opacities), text: style.text };
}
