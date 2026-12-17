import { describe, expect, it } from 'vitest';
import {
  CornerRadiusMode,
  FieldPlacement,
  PreviewDevice,
  PreviewStyle,
  SwatchSize,
  SwatchType,
  TooltipType,
  ZoomMode,
} from '@/enums/storefront-settings.enum';
import type { ApiStorefrontSettings } from '@/types/storefront-settings-api.types';
import { DEFAULT_STOREFRONT_SETTINGS } from '@/types/storefront-settings.types';
import {
  apiToStorefrontSettings,
  storefrontSettingsToApi,
} from '../storefront-settings-mapper.util';

/**
 * The wire payload from the API spec's `GET /api/storefront-settings/product`
 * example, with every field driven away from its default so a mapping that
 * silently drops one is visible.
 */
const WIRE: ApiStorefrontSettings = {
  previewExperience: {
    personalizationOpen: { desktop: PreviewStyle.PRODUCT_PAGE, mobile: PreviewStyle.MODAL },
    stickyPreview: { enabled: true },
    zoom: { mode: ZoomMode.CLICK, enableOnMobile: true },
    imageManipulation: { allowZoom: true, allowRotate: true, allowMove: true, resizeToFit: true },
  },
  optionStyles: {
    optionForm: {
      backgroundColor: { hex: '#F5F5F5', opacity: 90 },
      borderColor: { hex: '#000000', opacity: 100 },
      cornerRadius: { type: CornerRadiusMode.CUSTOM, customSize: 12 },
    },
    swatch: {
      type: SwatchType.CIRCLE,
      size: { type: SwatchSize.CUSTOM, customSize: 48 },
      color: { hex: '#FF0000', opacity: 100 },
    },
    tooltip: { type: TooltipType.CUSTOM_TEXT, customText: 'Choose your preferred option' },
    other: { allowCollapseEachOption: true, showScrollbar: true },
    formLocation: { mode: FieldPlacement.AFTER_FORM, selector: '#product-form' },
  },
  ctaButtons: {
    personalizedButton: {
      desktop: {
        backgroundColor: { hex: '#E91E8C', opacity: 100 },
        borderColor: { hex: '#000000', opacity: 100 },
        borderWidth: { type: 'custom', customSize: 2 },
        cornerRadius: { type: CornerRadiusMode.PILL, customSize: 20 },
        textColor: { hex: '#FFFFFF', opacity: 100 },
        fontSize: 18,
        text: 'Customize now',
      },
      mobile: {
        backgroundColor: { hex: '#E91E8C', opacity: 100 },
        borderColor: { hex: '#000000', opacity: 100 },
        borderWidth: { type: 'custom', customSize: 2 },
        cornerRadius: { type: CornerRadiusMode.PILL, customSize: 20 },
        textColor: { hex: '#FFFFFF', opacity: 100 },
        fontSize: 16,
        text: 'Customize now',
      },
    },
    share: { enabled: false },
    shareButton: {
      desktop: {
        backgroundColor: { hex: '#FFFFFF', opacity: 100 },
        borderColor: { hex: '#D9D9D9', opacity: 100 },
        borderWidth: { type: 'custom', customSize: 1 },
        cornerRadius: { type: CornerRadiusMode.ROUNDED, customSize: 8 },
        textColor: { hex: '#111111', opacity: 100 },
        fontSize: 16,
      },
      mobile: {
        backgroundColor: { hex: '#FFFFFF', opacity: 100 },
        borderColor: { hex: '#D9D9D9', opacity: 100 },
        borderWidth: { type: 'custom', customSize: 1 },
        cornerRadius: { type: CornerRadiusMode.ROUNDED, customSize: 8 },
        textColor: { hex: '#111111', opacity: 100 },
        fontSize: 16,
      },
    },
  },
} as ApiStorefrontSettings;

describe('apiToStorefrontSettings', () => {
  it('flattens every wire group onto the editor model', () => {
    const settings = apiToStorefrontSettings(WIRE);

    expect(settings.desktopPreviewStyle).toBe(PreviewStyle.PRODUCT_PAGE);
    expect(settings.mobilePreviewStyle).toBe(PreviewStyle.MODAL);
    expect(settings.keepArtworkVisible).toBe(true);
    expect(settings.zoomMode).toBe(ZoomMode.CLICK);
    expect(settings.enableZoomOnMobile).toBe(true);
    expect(settings.resizePreviewToFit).toBe(true);

    expect(settings.optionFormBackgroundColor).toBe('#F5F5F5');
    expect(settings.optionFormCornerRadius).toBe(12);
    expect(settings.swatchType).toBe(SwatchType.CIRCLE);
    expect(settings.swatchCustomSize).toBe(48);
    expect(settings.selectionColor).toBe('#FF0000');
    expect(settings.tooltipPlaceholder).toBe('Choose your preferred option');
    expect(settings.collapseOptionGroups).toBe(true);
    expect(settings.constrainOptionList).toBe(true);
    expect(settings.fieldPlacement).toBe(FieldPlacement.AFTER_FORM);

    expect(settings.showShareButton).toBe(false);
    /* The label is per device, nested in the style record — the API keeps it at
       `personalizedButton.{device}.text`. */
    expect(settings.personalizedButtonStyle[PreviewDevice.DESKTOP].text).toBe('Customize now');
    expect(settings.personalizedButtonStyle[PreviewDevice.DESKTOP].fontSize).toBe(18);
  });

  it('reads each device from its own wire record, never desktop for both', () => {
    // Desktop and mobile differ only in `fontSize` (18 vs 16) in the fixture,
    // so a mapper that read desktop twice would report 18 for mobile.
    const settings = apiToStorefrontSettings(WIRE);

    expect(settings.personalizedButtonStyle[PreviewDevice.DESKTOP].fontSize).toBe(18);
    expect(settings.personalizedButtonStyle[PreviewDevice.MOBILE].fontSize).toBe(16);
  });

  it('keeps opacity so a save cannot silently reset it to 100', () => {
    // The editor has no opacity control, so 90 survives only by round-tripping.
    expect(apiToStorefrontSettings(WIRE).colorOpacity.optionFormBackground).toBe(90);
  });

  it('carries the developer-only form selector through untouched', () => {
    expect(apiToStorefrontSettings(WIRE).fieldPlacementSelector).toBe('#product-form');
  });

  it('falls back to defaults for the empty button objects GET /defaults returns', () => {
    const sparse = {
      ...WIRE,
      ctaButtons: { ...WIRE.ctaButtons, personalizedButton: { desktop: {}, mobile: {} } },
    } as unknown as ApiStorefrontSettings;

    expect(apiToStorefrontSettings(sparse).personalizedButtonStyle).toEqual(
      DEFAULT_STOREFRONT_SETTINGS.personalizedButtonStyle,
    );
  });
});

describe('storefrontSettingsToApi', () => {
  it('round-trips the whole wire payload unchanged, both devices included', () => {
    const result = storefrontSettingsToApi(apiToStorefrontSettings(WIRE));

    expect(result.previewExperience).toEqual(WIRE.previewExperience);
    expect(result.optionStyles).toEqual(WIRE.optionStyles);
    expect(result.ctaButtons).toEqual(WIRE.ctaButtons);
  });

  it('preserves a mobile-only style instead of overwriting it with desktop', () => {
    /* The regression per-device storage exists to prevent: loading and saving
       used to replace mobile's 16px with desktop's 18px, silently discarding a
       style set from another client. */
    const result = storefrontSettingsToApi(apiToStorefrontSettings(WIRE));

    expect(result.ctaButtons.personalizedButton.mobile.fontSize).toBe(16);
    expect(result.ctaButtons.personalizedButton.desktop.fontSize).toBe(18);
  });

  it('preserves a mobile-only colour opacity, not just the style', () => {
    /* Opacity used to be stored once per colour and seeded from desktop, so a
       mobile alpha of 40 was silently rewritten to desktop's 100 on the next
       save — data loss on a field the editor cannot even display. */
    const wire = structuredClone(WIRE) as ApiStorefrontSettings;
    wire.ctaButtons.personalizedButton.mobile.backgroundColor.opacity = 40;

    const result = storefrontSettingsToApi(apiToStorefrontSettings(wire));

    expect(result.ctaButtons.personalizedButton.mobile.backgroundColor.opacity).toBe(40);
    expect(result.ctaButtons.personalizedButton.desktop.backgroundColor.opacity).toBe(100);
  });

  it('keeps the per-device Personalize label the API nests in each record', () => {
    const settings = apiToStorefrontSettings(WIRE);
    settings.personalizedButtonStyle[PreviewDevice.MOBILE].text = 'Tap to customize';

    const result = storefrontSettingsToApi(settings);

    expect(result.ctaButtons.personalizedButton.mobile.text).toBe('Tap to customize');
    expect(result.ctaButtons.personalizedButton.desktop.text).toBe('Customize now');
  });

  it('gives each device its own object so one cannot mutate the other', () => {
    const result = storefrontSettingsToApi(apiToStorefrontSettings(WIRE));

    expect(result.ctaButtons.shareButton.desktop).not.toBe(result.ctaButtons.shareButton.mobile);
    expect(result.ctaButtons.personalizedButton.desktop).not.toBe(
      result.ctaButtons.personalizedButton.mobile,
    );
  });

  it('sends a complete object for the defaults, since PUT overwrites wholesale', () => {
    const body = storefrontSettingsToApi(DEFAULT_STOREFRONT_SETTINGS);

    expect(Object.keys(body).sort()).toEqual(['ctaButtons', 'optionStyles', 'previewExperience']);
    expect(body.optionStyles.formLocation.selector).toBe('');
    expect(body.optionStyles.optionForm.backgroundColor.opacity).toBe(100);
  });

  /**
   * The exact body a real `PUT /storefront-settings/update/product` was
   * observed to accept, replayed through a full load-and-save cycle.
   *
   * A structural assertion (`toEqual` on the whole object) rather than a field
   * list: it catches a dropped field, an extra one, and a mis-nested one in a
   * single check — including the two shapes this feature got wrong before,
   * `text` nested inside each `personalizedButton.{device}` record, and both
   * devices carrying independent values.
   */
  it('replays the live update payload unchanged through load and save', () => {
    const live = {
      previewExperience: {
        personalizationOpen: { desktop: 'product_page_preview', mobile: 'modal_preview' },
        stickyPreview: { enabled: false },
        zoom: { mode: 'no_zoom', enableOnMobile: false },
        imageManipulation: {
          allowZoom: false,
          allowRotate: true,
          allowMove: false,
          resizeToFit: false,
        },
      },
      optionStyles: {
        optionForm: {
          backgroundColor: { hex: '#FFFFFF', opacity: 100 },
          borderColor: { hex: '#D9D9D9', opacity: 100 },
          cornerRadius: { type: 'rounded', customSize: 20 },
        },
        swatch: {
          type: 'square',
          size: { type: 'medium', customSize: 32 },
          color: { hex: '#E91E8C', opacity: 100 },
        },
        tooltip: { type: 'no_tooltip', customText: '' },
        other: { allowCollapseEachOption: false, showScrollbar: false },
        formLocation: { mode: 'auto', selector: '' },
      },
      ctaButtons: {
        personalizedButton: {
          desktop: {
            backgroundColor: { hex: '#E91E8C', opacity: 100 },
            borderColor: { hex: '#E91E8C', opacity: 100 },
            borderWidth: { type: 'none', customSize: 2 },
            cornerRadius: { type: 'rounded', customSize: 12 },
            textColor: { hex: '#FFFFFF', opacity: 100 },
            fontSize: 16,
            text: 'Personalize',
          },
          mobile: {
            backgroundColor: { hex: '#E91E8C', opacity: 100 },
            borderColor: { hex: '#E91E8C', opacity: 100 },
            borderWidth: { type: 'none', customSize: 2 },
            cornerRadius: { type: 'rounded', customSize: 12 },
            textColor: { hex: '#FFFFFF', opacity: 100 },
            fontSize: 16,
            text: 'Personalize',
          },
        },
        share: { enabled: true },
        shareButton: {
          desktop: {
            backgroundColor: { hex: '#FFFFFF', opacity: 100 },
            borderColor: { hex: '#D9D9D9', opacity: 100 },
            borderWidth: { type: 'custom', customSize: 1 },
            cornerRadius: { type: 'rounded', customSize: 12 },
            textColor: { hex: '#111111', opacity: 100 },
            fontSize: 16,
          },
          mobile: {
            backgroundColor: { hex: '#FFFFFF', opacity: 100 },
            borderColor: { hex: '#D9D9D9', opacity: 100 },
            borderWidth: { type: 'custom', customSize: 1 },
            cornerRadius: { type: 'rounded', customSize: 12 },
            textColor: { hex: '#111111', opacity: 100 },
            fontSize: 16,
          },
        },
      },
    } as ApiStorefrontSettings;

    expect(storefrontSettingsToApi(apiToStorefrontSettings(live))).toEqual(live);
  });

  /**
   * Guards the group/key layout on its own, so a regression names the group
   * that drifted rather than dumping a whole-object diff.
   */
  it('matches the nesting the live update endpoint accepts', () => {
    const body = storefrontSettingsToApi(DEFAULT_STOREFRONT_SETTINGS);

    expect(Object.keys(body.previewExperience).sort()).toEqual([
      'imageManipulation',
      'personalizationOpen',
      'stickyPreview',
      'zoom',
    ]);
    expect(Object.keys(body.previewExperience.personalizationOpen).sort()).toEqual([
      'desktop',
      'mobile',
    ]);
    expect(Object.keys(body.optionStyles).sort()).toEqual([
      'formLocation',
      'optionForm',
      'other',
      'swatch',
      'tooltip',
    ]);
    expect(Object.keys(body.ctaButtons).sort()).toEqual([
      'personalizedButton',
      'share',
      'shareButton',
    ]);

    for (const device of [PreviewDevice.DESKTOP, PreviewDevice.MOBILE]) {
      /* The Personalize record is the Share record plus `text`. */
      expect(Object.keys(body.ctaButtons.personalizedButton[device]).sort()).toEqual([
        'backgroundColor',
        'borderColor',
        'borderWidth',
        'cornerRadius',
        'fontSize',
        'text',
        'textColor',
      ]);
      expect(Object.keys(body.ctaButtons.shareButton[device]).sort()).toEqual([
        'backgroundColor',
        'borderColor',
        'borderWidth',
        'cornerRadius',
        'fontSize',
        'textColor',
      ]);
    }
  });
});
