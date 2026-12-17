/**
 * Derived availability for Storefront Settings controls.
 *
 * Every function here answers "is this control editable right now?" from the
 * current settings. Availability is **never stored** — deriving it at render
 * means a flag can't desync from the setting that gates it.
 *
 * Keep these pure and free of React so they can be unit tested directly.
 */

import {
  BorderWidthMode,
  CornerRadiusMode,
  FieldPlacement,
  PreviewDevice,
  PreviewStyle,
  SwatchSize,
  TooltipType,
  ZoomMode,
} from '@/enums/storefront-settings.enum';
import type { ButtonStyle, StorefrontSettings } from './storefront-settings.types';

/**
 * The sticky-preview toggle applies to the popup modal only — pinning artwork
 * is meaningless when personalization already renders on the product page.
 */
export function isKeepArtworkVisibleAvailable(settings: StorefrontSettings): boolean {
  // Desktop-scoped setting, so it follows the desktop value alone.
  return settings.desktopPreviewStyle === PreviewStyle.MODAL;
}

/** Mobile zoom is meaningless when no zoom behavior is selected (spec §5.1). */
export function isMobileZoomAvailable(settings: StorefrontSettings): boolean {
  return settings.zoomMode !== ZoomMode.NONE;
}

/**
 * The zoom behavior a given device actually gets.
 *
 * `zoomMode` picks the behavior, but on a phone it only applies while
 * `enableZoomOnMobile` is on — so mobile falls back to `NONE` rather than the
 * chosen mode. Desktop ignores that toggle entirely.
 *
 * Derived rather than stored, so turning mobile zoom off and on again restores
 * the mode the merchant picked instead of clearing it.
 */
export function resolveZoomModeForDevice(
  settings: StorefrontSettings,
  device: PreviewDevice,
): ZoomMode {
  if (device === PreviewDevice.MOBILE && !settings.enableZoomOnMobile) {
    return ZoomMode.NONE;
  }
  return settings.zoomMode;
}

/** Swatch custom size only applies to the `CUSTOM` size preset (spec §5.2). */
export function isSwatchCustomSizeAvailable(settings: StorefrontSettings): boolean {
  return settings.swatchSize === SwatchSize.CUSTOM;
}

/** Tooltip text is only used by the `CUSTOM_TEXT` tooltip type (spec §5.2). */
export function isTooltipPlaceholderAvailable(settings: StorefrontSettings): boolean {
  return settings.tooltipType === TooltipType.CUSTOM_TEXT;
}

/**
 * The tooltip a shopper reads when hovering a `Select type` swatch, or `null`
 * when the storefront shows none.
 *
 * Only `CUSTOM_TEXT` with actual content yields a tooltip: the type gates it,
 * and a placeholder that is empty or all whitespace would otherwise open an
 * empty bubble on hover. Trimmed here so the caller renders exactly what shows.
 *
 * `NONE` ("No tooltip") returns `null` — the shopper hovers a chip and nothing
 * opens, which is the whole point of that choice.
 *
 * `OPTION_VALUE` returns `null` for now — its tooltip is the option's own value,
 * which the preview's sample swatches do not carry (they are all the same
 * artwork). Wire it up when the preview gains per-option values.
 */
export function resolveSwatchTooltipText(settings: StorefrontSettings): string | null {
  if (settings.tooltipType !== TooltipType.CUSTOM_TEXT) return null;

  const text = settings.tooltipPlaceholder.trim();
  return text === '' ? null : text;
}

/**
 * "Show scrollbar in options" applies to the modal preview only — per its own
 * helper string: "Choose Modal Preview to edit this setting" (spec §5.2).
 */
export function isScrollbarSettingAvailable(settings: StorefrontSettings): boolean {
  // Editable as soon as either device uses the modal preview.
  return (
    settings.desktopPreviewStyle === PreviewStyle.MODAL ||
    settings.mobilePreviewStyle === PreviewStyle.MODAL
  );
}

/**
 * The CSS selector field is only editable — and only meaningful — when the form
 * is anchored to a specific element.
 *
 * The wire contract states it plainly: "Required when mode is not auto; ignored
 * (and may be empty) under auto" (`OptionFormLocationDto.selector`). So `AUTO`
 * hides the field, and every other mode must collect one.
 */
export function isFieldPlacementSelectorAvailable(settings: StorefrontSettings): boolean {
  return settings.fieldPlacement !== FieldPlacement.AUTO;
}

/**
 * Whether the form-location pair (`mode` + `selector`) is a config the BE will
 * accept.
 *
 * A non-auto mode with a blank selector is invalid per the DTO above: the
 * storefront would have no element to anchor the option form to. Save is
 * blocked on this rather than the merchant discovering it as a broken
 * storefront, and it is derived — never stored — so it cannot desync from the
 * mode that gates it.
 */
export function isFieldPlacementValid(settings: StorefrontSettings): boolean {
  if (!isFieldPlacementSelectorAvailable(settings)) return true;
  return settings.fieldPlacementSelector.trim() !== '';
}

/** Numeric border width is only editable under the `CUSTOM` preset (spec §5.3). */
export function isButtonBorderWidthAvailable(style: ButtonStyle): boolean {
  return style.borderWidthMode === BorderWidthMode.CUSTOM;
}

/** Numeric corner radius is only editable under the `CUSTOM` preset (spec §5.3). */
export function isButtonCornerRadiusAvailable(style: ButtonStyle): boolean {
  return style.cornerRadiusMode === CornerRadiusMode.CUSTOM;
}
