/**
 * Storefront Settings — flat editor model ⇄ nested API DTO.
 *
 * `StorefrontSettings` is flat (`optionFormBackgroundColor: string`); the wire
 * DTO is three nested groups with `{hex, opacity}` colours. These two functions
 * are the only place that difference is expressed — everything else on either
 * side works in its own shape.
 *
 * Enum *values* are typed against the generated DTO unions in
 * `@/enums/storefront-settings.enum`, so enum fields copy straight across with
 * no translation table — and a BE value rename breaks the build there.
 *
 * Every BE leaf field is mapped, and every mapped field has an editor control —
 * there are no parked or write-only settings left on either side.
 *
 * CTA styles **and their colour opacities** are read and written **per device**
 * — `desktop` and `mobile` are carried independently end to end, so styling one
 * viewport never overwrites the other. The scope select on each CTA section
 * only chooses which device the controls write.
 *
 * Colour opacity is editable: every `{hex, opacity}` pair on the wire is backed
 * by a control in `ColorInputRow`, and the preview honours the alpha through
 * `withOpacity` so it agrees with what the storefront will paint.
 */

import {
  apiToButtonOpacities,
  apiToButtonStyle,
  apiToPersonalizedButtonStyle,
  buttonStyleToApi,
  personalizedButtonStyleToApi,
} from './storefront-settings-button-mapper.util';
import { PreviewDevice } from '@/enums/storefront-settings.enum';
import type { ApiStorefrontSettings } from '@/types/storefront-settings-api.types';
import {
  DEFAULT_STOREFRONT_SETTINGS,
  type StorefrontSettings,
} from '@/types/storefront-settings.types';

/**
 * Wire → editor.
 *
 * Every field falls back to `DEFAULT_STOREFRONT_SETTINGS` rather than trusting
 * the payload: `GET /defaults` ships `personalizedButton: { desktop: {} }`, so
 * "present but empty" is a shape the API genuinely returns.
 */
export function apiToStorefrontSettings(api: ApiStorefrontSettings): StorefrontSettings {
  const preview = api?.previewExperience;
  const options = api?.optionStyles;
  const cta = api?.ctaButtons;

  const shareButton = cta?.shareButton?.desktop;
  const personalizedButton = cta?.personalizedButton?.desktop;

  return {
    desktopPreviewStyle:
      preview?.personalizationOpen?.desktop ?? DEFAULT_STOREFRONT_SETTINGS.desktopPreviewStyle,
    mobilePreviewStyle:
      preview?.personalizationOpen?.mobile ?? DEFAULT_STOREFRONT_SETTINGS.mobilePreviewStyle,
    keepArtworkVisible:
      preview?.stickyPreview?.enabled ?? DEFAULT_STOREFRONT_SETTINGS.keepArtworkVisible,
    zoomMode: preview?.zoom?.mode ?? DEFAULT_STOREFRONT_SETTINGS.zoomMode,
    enableZoomOnMobile:
      preview?.zoom?.enableOnMobile ?? DEFAULT_STOREFRONT_SETTINGS.enableZoomOnMobile,
    allowZoom: preview?.imageManipulation?.allowZoom ?? DEFAULT_STOREFRONT_SETTINGS.allowZoom,
    allowRotate: preview?.imageManipulation?.allowRotate ?? DEFAULT_STOREFRONT_SETTINGS.allowRotate,
    allowMove: preview?.imageManipulation?.allowMove ?? DEFAULT_STOREFRONT_SETTINGS.allowMove,
    resizePreviewToFit:
      preview?.imageManipulation?.resizeToFit ?? DEFAULT_STOREFRONT_SETTINGS.resizePreviewToFit,

    optionFormBackgroundColor:
      options?.optionForm?.backgroundColor?.hex ??
      DEFAULT_STOREFRONT_SETTINGS.optionFormBackgroundColor,
    optionFormBorderColor:
      options?.optionForm?.borderColor?.hex ?? DEFAULT_STOREFRONT_SETTINGS.optionFormBorderColor,
    optionFormCornerRadiusMode:
      options?.optionForm?.cornerRadius?.type ??
      DEFAULT_STOREFRONT_SETTINGS.optionFormCornerRadiusMode,
    optionFormCornerRadius:
      options?.optionForm?.cornerRadius?.customSize ??
      DEFAULT_STOREFRONT_SETTINGS.optionFormCornerRadius,
    collapseOptionGroups:
      options?.other?.allowCollapseEachOption ?? DEFAULT_STOREFRONT_SETTINGS.collapseOptionGroups,
    /* `showScrollbar` is the only unclaimed boolean in `other`; pending BE
       confirmation that it means the editor's "constrain long option list".
       Spec §4.2 scopes it to Modal Preview, but nothing enforces that here —
       the mapper copies it unconditionally. Gate it if a scoped control lands. */
    constrainOptionList:
      options?.other?.showScrollbar ?? DEFAULT_STOREFRONT_SETTINGS.constrainOptionList,
    swatchType: options?.swatch?.type ?? DEFAULT_STOREFRONT_SETTINGS.swatchType,
    swatchSize: options?.swatch?.size?.type ?? DEFAULT_STOREFRONT_SETTINGS.swatchSize,
    swatchCustomSize:
      options?.swatch?.size?.customSize ?? DEFAULT_STOREFRONT_SETTINGS.swatchCustomSize,
    selectionColor: options?.swatch?.color?.hex ?? DEFAULT_STOREFRONT_SETTINGS.selectionColor,
    tooltipType: options?.tooltip?.type ?? DEFAULT_STOREFRONT_SETTINGS.tooltipType,
    tooltipPlaceholder:
      options?.tooltip?.customText ?? DEFAULT_STOREFRONT_SETTINGS.tooltipPlaceholder,
    fieldPlacement: options?.formLocation?.mode ?? DEFAULT_STOREFRONT_SETTINGS.fieldPlacement,
    fieldPlacementSelector:
      options?.formLocation?.selector ?? DEFAULT_STOREFRONT_SETTINGS.fieldPlacementSelector,

    showShareButton: cta?.share?.enabled ?? DEFAULT_STOREFRONT_SETTINGS.showShareButton,
    /* Each device is read from its own wire record, so a mobile-only style set
       by another client survives a load-and-save here. */
    shareButtonStyle: {
      [PreviewDevice.DESKTOP]: apiToButtonStyle(shareButton),
      [PreviewDevice.MOBILE]: apiToButtonStyle(cta?.shareButton?.mobile),
    },
    personalizedButtonStyle: {
      [PreviewDevice.DESKTOP]: apiToPersonalizedButtonStyle(personalizedButton),
      [PreviewDevice.MOBILE]: apiToPersonalizedButtonStyle(cta?.personalizedButton?.mobile),
    },

    colorOpacity: {
      optionFormBackground: options?.optionForm?.backgroundColor?.opacity ?? 100,
      optionFormBorder: options?.optionForm?.borderColor?.opacity ?? 100,
      swatchSelection: options?.swatch?.color?.opacity ?? 100,
    },

    /* Read per device, like the styles: a mobile-only alpha set by another
       client must survive a Save from this screen. */
    shareButtonOpacity: {
      [PreviewDevice.DESKTOP]: apiToButtonOpacities(shareButton),
      [PreviewDevice.MOBILE]: apiToButtonOpacities(cta?.shareButton?.mobile),
    },
    personalizedButtonOpacity: {
      [PreviewDevice.DESKTOP]: apiToButtonOpacities(personalizedButton),
      [PreviewDevice.MOBILE]: apiToButtonOpacities(cta?.personalizedButton?.mobile),
    },
  };
}

/**
 * Editor → wire. The exact inverse of `apiToStorefrontSettings`, and the body of
 * `PUT update/:page` — a full-object overwrite, so every field is always sent.
 *
 * Returns `ApiStorefrontSettings` (all three groups present) rather than the
 * PUT body type, whose groups are optional: this function never omits one, and
 * the complete object is assignable to the body.
 */
export function storefrontSettingsToApi(settings: StorefrontSettings): ApiStorefrontSettings {
  const opacity = settings.colorOpacity;

  return {
    previewExperience: {
      personalizationOpen: {
        desktop: settings.desktopPreviewStyle,
        mobile: settings.mobilePreviewStyle,
      },
      stickyPreview: { enabled: settings.keepArtworkVisible },
      zoom: { mode: settings.zoomMode, enableOnMobile: settings.enableZoomOnMobile },
      imageManipulation: {
        allowZoom: settings.allowZoom,
        allowRotate: settings.allowRotate,
        allowMove: settings.allowMove,
        resizeToFit: settings.resizePreviewToFit,
      },
    },
    optionStyles: {
      optionForm: {
        backgroundColor: {
          hex: settings.optionFormBackgroundColor,
          opacity: opacity.optionFormBackground,
        },
        borderColor: { hex: settings.optionFormBorderColor, opacity: opacity.optionFormBorder },
        cornerRadius: {
          type: settings.optionFormCornerRadiusMode,
          customSize: settings.optionFormCornerRadius,
        },
      },
      swatch: {
        type: settings.swatchType,
        size: { type: settings.swatchSize, customSize: settings.swatchCustomSize },
        color: { hex: settings.selectionColor, opacity: opacity.swatchSelection },
      },
      tooltip: { type: settings.tooltipType, customText: settings.tooltipPlaceholder },
      other: {
        allowCollapseEachOption: settings.collapseOptionGroups,
        showScrollbar: settings.constrainOptionList,
      },
      formLocation: {
        mode: settings.fieldPlacement,
        selector: settings.fieldPlacementSelector,
      },
    },
    ctaButtons: {
      /* Each device is converted from its own editor record — style *and*
         opacity — so a value set on one viewport is never sent as the other's. */
      personalizedButton: {
        desktop: personalizedButtonStyleToApi(
          settings.personalizedButtonStyle[PreviewDevice.DESKTOP],
          settings.personalizedButtonOpacity[PreviewDevice.DESKTOP],
        ),
        mobile: personalizedButtonStyleToApi(
          settings.personalizedButtonStyle[PreviewDevice.MOBILE],
          settings.personalizedButtonOpacity[PreviewDevice.MOBILE],
        ),
      },
      share: { enabled: settings.showShareButton },
      shareButton: {
        desktop: buttonStyleToApi(
          settings.shareButtonStyle[PreviewDevice.DESKTOP],
          settings.shareButtonOpacity[PreviewDevice.DESKTOP],
        ),
        mobile: buttonStyleToApi(
          settings.shareButtonStyle[PreviewDevice.MOBILE],
          settings.shareButtonOpacity[PreviewDevice.MOBILE],
        ),
      },
    },
  };
}
