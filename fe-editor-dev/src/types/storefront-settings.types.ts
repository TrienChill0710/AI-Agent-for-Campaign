/**
 * Storefront Settings — buyer-facing storefront configuration.
 *
 * These values describe how the *storefront* presents personalization to
 * shoppers. They never affect the editor's own UI — see
 * `docs/storefront-settings-design-spec.md` §1a (containment rule).
 *
 * Persisted through `/api/storefront-settings`. This flat shape is the editor's
 * own model; the nested wire DTO lives in `./storefront-settings-api.types` and
 * the two are bridged by `@/lib/storefront-settings/storefront-settings-mapper.util`.
 *
 * Setting values with a fixed value set are enums in
 * `@/enums/storefront-settings.enum`. Derived availability lives in
 * `./storefront-settings-availability`, never as a stored flag.
 */

import {
  BorderWidthMode,
  CornerRadiusMode,
  FieldPlacement,
  PreviewDevice,
  PreviewStyle,
  SwatchSize,
  SwatchType,
  TooltipType,
  ZoomMode,
} from '@/enums/storefront-settings.enum';

// ── Button style (shared shape) ────────────────────────────────────────

/**
 * Visual styling for one storefront call-to-action button.
 *
 * Used twice — the Share button and the Personalized button — with identical
 * fields, so the shape is defined once (design spec §5.3 / §5.4).
 *
 * Colour fields are user-authored strings. They reach an inline `style`
 * attribute inside the preview pane only, and must pass through the
 * validate-and-clamp boundary in `lib/storefront-settings/` first.
 */
export interface ButtonStyle {
  /** Hex fill, e.g. `#FFFFFF`. */
  backgroundColor: string;
  /** Hex border colour. */
  borderColor: string;
  borderWidthMode: BorderWidthMode;
  /** Pixels. Only meaningful when `borderWidthMode` is `CUSTOM`. */
  borderWidth: number;
  cornerRadiusMode: CornerRadiusMode;
  /** Pixels. Only meaningful when `cornerRadiusMode` is `CUSTOM`. */
  cornerRadius: number;
  /** Pixels. */
  fontSize: number;
  /** Hex label colour. */
  textColor: string;
}

/**
 * Storefront CTA defaults, from the Personalize button in Figma `175:89487`:
 * 2px border, radius/12, T14/Bold label.
 *
 * `fontSize` and `cornerRadius` reach the preview as inline CSS via
 * `buttonStyleToCss`, so they override `.cta`'s token styling — a mismatch
 * here silently repaints the button no matter what the stylesheet says.
 *
 * The colours stay `#FFFFFF`: `resolveColors` reads that as "merchant has not
 * chosen", letting the variant's tokens paint the button instead.
 */
export const DEFAULT_BUTTON_STYLE: ButtonStyle = {
  backgroundColor: '#FFFFFF',
  borderColor: '#FFFFFF',
  borderWidthMode: BorderWidthMode.CUSTOM,
  borderWidth: 2,
  cornerRadiusMode: CornerRadiusMode.CUSTOM,
  cornerRadius: 12,
  fontSize: 14,
  textColor: '#FFFFFF',
};

/**
 * The three alphas one CTA's colours carry on the wire.
 *
 * Round-tripped, never edited: the editor has no opacity control, so these are
 * held only to be handed back unchanged. Stored **per device** alongside the
 * style — the wire keeps `shareButton.{device}.backgroundColor.opacity`
 * independently, so folding them into one shared record would write desktop's
 * alpha over a mobile-only value on the next save.
 *
 * Deliberately a sibling of `ButtonStyle` rather than a field on it: adding it
 * to `ButtonStyle` would make `opacity` a member of `ButtonStyleField`, which
 * is the set of fields the style controls may write.
 */
export interface ButtonColorOpacity {
  background: number;
  border: number;
  text: number;
}

/** All-opaque, matching what the editor's UI implies when it shows `100 %`. */
export const DEFAULT_BUTTON_COLOR_OPACITY: ButtonColorOpacity = {
  background: 100,
  border: 100,
  text: 100,
};

/** The Personalize CTA carries its own label alongside the shared style. */
export interface PersonalizedButtonStyle extends ButtonStyle {
  /** Button label, e.g. `Personalize`. Stored per device, like the style. */
  text: string;
}

/** Default Personalize CTA: the shared style plus the label the design ships. */
export const DEFAULT_PERSONALIZED_BUTTON_STYLE: PersonalizedButtonStyle = {
  ...DEFAULT_BUTTON_STYLE,
  text: 'Personalize',
};

/**
 * One value per device, mirroring how the API stores every CTA
 * (`shareButton.{desktop,mobile}`). The two are **fully independent** — editing
 * the desktop style never touches mobile — so the scope select on a section
 * header only chooses which one the controls below it write.
 */
export type ByDevice<T> = Record<PreviewDevice, T>;

export type DeviceButtonStyle = ByDevice<ButtonStyle>;
export type DevicePersonalizedButtonStyle = ByDevice<PersonalizedButtonStyle>;

/**
 * One `(key, value)` write against a `ButtonStyle`, as an argument tuple.
 *
 * A per-field union rather than a `<K extends keyof ButtonStyle>` method
 * generic: TypeScript compares generic callbacks bivariantly, so a handler
 * whose own writer is keyed on the wider `PersonalizedButtonStyle` (the
 * Personalize CTA, which adds `text`) cannot satisfy the narrower generic —
 * while this union is plain assignability and does. Each key stays paired with
 * exactly its own value type, so `('fontSize', '12px')` is still an error.
 */
export type ButtonStyleField = {
  [K in keyof ButtonStyle]: [key: K, value: ButtonStyle[K]];
}[keyof ButtonStyle];

/**
 * Both devices start from the same defaults but as **separate spread copies** —
 * a shared reference would make an edit on desktop silently repaint mobile,
 * which is exactly the bug per-device storage exists to prevent.
 */
export const DEFAULT_DEVICE_BUTTON_STYLE: DeviceButtonStyle = {
  [PreviewDevice.DESKTOP]: { ...DEFAULT_BUTTON_STYLE },
  [PreviewDevice.MOBILE]: { ...DEFAULT_BUTTON_STYLE },
};

export const DEFAULT_DEVICE_PERSONALIZED_BUTTON_STYLE: DevicePersonalizedButtonStyle = {
  [PreviewDevice.DESKTOP]: { ...DEFAULT_PERSONALIZED_BUTTON_STYLE },
  [PreviewDevice.MOBILE]: { ...DEFAULT_PERSONALIZED_BUTTON_STYLE },
};

// ── Round-tripped wire fields ──────────────────────────────────────────

/**
 * The **non-CTA** colours on the wire that carry an `opacity` alongside their
 * hex. The CTA colours' opacities are not here — they live per device in
 * `shareButtonOpacity` / `personalizedButtonOpacity`, because the wire stores
 * them per device too.
 *
 * The editor has no opacity control — `ColorInputRow` renders a fixed `100 %` —
 * so these are stored purely to be handed back unchanged on save. Without them
 * a merchant's 90 % background, set from another client, would be silently
 * reset to 100 the first time someone pressed Save here.
 */
export type ColorOpacityField = 'optionFormBackground' | 'optionFormBorder' | 'swatchSelection';

/** All opacities at full strength — the value the editor's UI implies. */
export const DEFAULT_COLOR_OPACITY: Record<ColorOpacityField, number> = {
  optionFormBackground: 100,
  optionFormBorder: 100,
  swatchSelection: 100,
};

// ── Settings ───────────────────────────────────────────────────────────

export interface StorefrontSettings {
  // Tab: Preview experience (spec §5.1)

  /*
   * There is deliberately no `previewStyleScope` here. Which device the "Show
   * personalized options" section is editing is pointer state owned by
   * `PreviewInteractionScreen`, like the CTA sections' own scopes: the wire has
   * no field for it, so holding it in the saved settings made `isDirty` true —
   * and lit up Save — just by switching the select.
   */

  /** How personalization opens, held per device. */
  desktopPreviewStyle: PreviewStyle;
  mobilePreviewStyle: PreviewStyle;
  /** Pin the artwork while the buyer scrolls. Modal preview, desktop only. */
  keepArtworkVisible: boolean;
  zoomMode: ZoomMode;
  /** Allow the selected zoom behavior on mobile. Irrelevant when `zoomMode` is `NONE`. */
  enableZoomOnMobile: boolean;
  /** Offer a zoom control on uploaded artwork. */
  allowZoom: boolean;
  /** Offer a rotate control on uploaded artwork. */
  allowRotate: boolean;
  /** Offer a move control on uploaded artwork. */
  allowMove: boolean;
  /** Shrink the preview so image controls fit alongside it. */
  resizePreviewToFit: boolean;

  // Screen: Option styles (Figma `184:129322`)

  /** Hex fill behind the personalization option form. */
  optionFormBackgroundColor: string;
  /** Hex border colour of the option form. */
  optionFormBorderColor: string;
  optionFormCornerRadiusMode: CornerRadiusMode;
  /** Pixels. Only meaningful when `optionFormCornerRadiusMode` is `CUSTOM`. */
  optionFormCornerRadius: number;
  /** Collapse each option group into an accordion. */
  collapseOptionGroups: boolean;
  /** Cap a long option list's height and scroll it. Modal preview only. */
  constrainOptionList: boolean;
  swatchType: SwatchType;
  swatchSize: SwatchSize;
  /** Pixels, 16–64. Only meaningful when `swatchSize` is `CUSTOM`. */
  swatchCustomSize: number;
  /** Hex ring/check colour on the selected swatch. */
  selectionColor: string;
  tooltipType: TooltipType;
  /** Free text shown on swatch hover. Only used when `tooltipType` is `CUSTOM_TEXT`. */
  tooltipPlaceholder: string;
  fieldPlacement: FieldPlacement;
  /**
   * CSS selector the storefront anchors the option form to, e.g.
   * `.product-form`. Required by the wire contract whenever `fieldPlacement` is
   * not `AUTO`, and edited in `FieldPlacementSection` under exactly that
   * condition — `isFieldPlacementValid` gates Save on it.
   *
   * Storefront-side configuration only. Never interpolate it into a style
   * attribute or a DOM query inside the editor.
   */
  fieldPlacementSelector: string;

  // Tab: Storefront actions (spec §5.3)

  /** Render the Share call-to-action in the storefront. Not per-device. */
  showShareButton: boolean;
  /**
   * Share CTA styling, **stored per device** — the API keeps
   * `shareButton.{desktop,mobile}` independently, and the scope select on the
   * section header picks which one the controls write.
   */
  shareButtonStyle: DeviceButtonStyle;

  // Screen: CTA buttons (spec §5.4)

  /**
   * Personalize CTA styling and label, **per device**. `text` lives inside the
   * style record because the API nests it there
   * (`personalizedButton.{desktop,mobile}.text`), so a merchant can shorten the
   * label on mobile without touching desktop.
   */
  personalizedButtonStyle: DevicePersonalizedButtonStyle;

  /**
   * Per-colour alpha for the option-form and swatch colours. Edited through
   * each `ColorInputRow`'s opacity field — see `ColorOpacityField`.
   */
  colorOpacity: Record<ColorOpacityField, number>;
  /**
   * CTA colour alphas, held **per device** so styling one viewport never
   * overwrites the other's alpha. Edited alongside the colours themselves.
   */
  shareButtonOpacity: ByDevice<ButtonColorOpacity>;
  personalizedButtonOpacity: ByDevice<ButtonColorOpacity>;
}

/**
 * Defaults per design spec §5.1–5.4: every toggle OFF, modal preview, no zoom.
 *
 * The two CTA style records are **spread copies**, not shared references — a
 * shared object literal would make edits to one button (or one device) silently
 * mutate the other.
 */
export const DEFAULT_STOREFRONT_SETTINGS: StorefrontSettings = {
  desktopPreviewStyle: PreviewStyle.MODAL,
  mobilePreviewStyle: PreviewStyle.MODAL,
  keepArtworkVisible: false,
  zoomMode: ZoomMode.NONE,
  enableZoomOnMobile: false,
  allowZoom: false,
  allowRotate: false,
  allowMove: false,
  resizePreviewToFit: false,

  optionFormBackgroundColor: '#FFFFFF',
  optionFormBorderColor: '#FFFFFF',
  optionFormCornerRadiusMode: CornerRadiusMode.CUSTOM,
  optionFormCornerRadius: 20,
  collapseOptionGroups: false,
  constrainOptionList: false,
  swatchType: SwatchType.ROUND,
  swatchSize: SwatchSize.CUSTOM,
  /* Mid-range of the 16–64 band, so the starting chip reads as a deliberate
     size rather than sitting near the minimum. */
  swatchCustomSize: 32,
  selectionColor: '#FFFFFF',
  tooltipType: TooltipType.CUSTOM_TEXT,
  tooltipPlaceholder: '',
  fieldPlacement: FieldPlacement.AUTO,
  fieldPlacementSelector: '',

  /* On, matching the reference frame (`336:66781`), whose preview draws the
     Share CTA under Add to cart. */
  showShareButton: true,
  shareButtonStyle: {
    [PreviewDevice.DESKTOP]: { ...DEFAULT_BUTTON_STYLE },
    [PreviewDevice.MOBILE]: { ...DEFAULT_BUTTON_STYLE },
  },

  /* Each device gets its own copy, carrying the label the design ships on the
     storefront CTA — merchant-editable per device on the CTA buttons screen. */
  personalizedButtonStyle: {
    [PreviewDevice.DESKTOP]: { ...DEFAULT_PERSONALIZED_BUTTON_STYLE },
    [PreviewDevice.MOBILE]: { ...DEFAULT_PERSONALIZED_BUTTON_STYLE },
  },

  /* Spread copy: the record is mutated per-field by the API mapper, so sharing
     the module-level constant would leak one shop's opacities into the next. */
  colorOpacity: { ...DEFAULT_COLOR_OPACITY },
  /* Per device, and a separate copy each — same reason as the style records. */
  shareButtonOpacity: {
    [PreviewDevice.DESKTOP]: { ...DEFAULT_BUTTON_COLOR_OPACITY },
    [PreviewDevice.MOBILE]: { ...DEFAULT_BUTTON_COLOR_OPACITY },
  },
  personalizedButtonOpacity: {
    [PreviewDevice.DESKTOP]: { ...DEFAULT_BUTTON_COLOR_OPACITY },
    [PreviewDevice.MOBILE]: { ...DEFAULT_BUTTON_COLOR_OPACITY },
  },
};
