/**
 * Storefront Settings — the **wire** shape of `/api/storefront-settings`.
 *
 * These are now **aliases over the generated DTOs** in `@/lib/api/types.gen`
 * (`pnpm generate-api`), not hand-written mirrors. Keeping the aliases means the
 * mapper and service keep reading in domain language (`ApiColor`,
 * `ApiOptionStyles`) while the actual field list stays owned by the BE spec — a
 * BE rename now breaks the build instead of drifting silently.
 *
 * The wire model is nested in three groups (`previewExperience` /
 * `optionStyles` / `ctaButtons`); the editor's own model in
 * `./storefront-settings.types` is deliberately **flat**. The two are bridged by
 * `@/lib/storefront-settings/storefront-settings-mapper.util`.
 */

import type {
  ShareButtonStyleDto,
  ColorValueDto,
  CtaButtonsDto,
  OptionStylesDto,
  PersonalizedButtonStyleDto,
  PreviewExperienceDto,
  StorefrontSettingsDataDto,
  StorefrontSettingsResponseDto,
  UpdateStorefrontSettingsDto,
} from '@/lib/api/types.gen';

/**
 * Storefront page a settings record targets. One record per page, per shop.
 *
 * The BE currently publishes `product` only; `cart` exists in the design but
 * has no endpoint, so this narrows to whatever the spec declares.
 */
export type StorefrontSettingsPage = StorefrontSettingsResponseDto['page'];

/**
 * Tab of the page selector. Wider than `StorefrontSettingsPage`: `cart` has a
 * UI (a local, unsaved draft) but no endpoint yet, so a tab is not a page the
 * API serves.
 */
export type StorefrontSettingsTab = 'product' | 'cart';

/** Tabs that render a settings screen; selecting any other is ignored. */
export const STOREFRONT_SETTINGS_ENABLED_TABS: readonly StorefrontSettingsTab[] = [
  'product',
  'cart',
];

// ── Shared wire primitives ─────────────────────────────────────────────

/**
 * A colour on the wire (`{ hex, opacity }`). The editor stores only `hex`;
 * `opacity` is round-tripped untouched so a value set by another client is not
 * reset on save.
 */
export type ApiColor = ColorValueDto;

// ── previewExperience ──────────────────────────────────────────────────

/**
 * How personalization opens (per device), sticky preview, zoom, and which
 * transform controls the buyer gets on their uploaded artwork.
 */
export type ApiPreviewExperience = PreviewExperienceDto;

// ── optionStyles ───────────────────────────────────────────────────────

/**
 * Option form chrome, swatch, tooltip, `other` toggles and form location.
 *
 * Two fields have no editor control and are round-tripped untouched:
 * - `formLocation.selector` — merchant-authored CSS selector, e.g.
 *   `.product-form`. **Never** interpolate it into a style attribute or DOM
 *   query in the editor; it is storefront-side configuration, not editor input.
 * - `other.showScrollbar` — mapped to the editor's `constrainOptionList`.
 */
export type ApiOptionStyles = OptionStylesDto;

// ── ctaButtons ─────────────────────────────────────────────────────────

/** Visual styling for one storefront CTA button, per device. */
export type ApiButtonStyle = ShareButtonStyleDto;

/** The personalize CTA additionally carries its own label (`text`). */
export type ApiPersonalizedButtonStyle = PersonalizedButtonStyleDto;

/**
 * Both CTAs are stored per device. The editor exposes a single style for each,
 * so the mapper reads `desktop` and writes both — see the mapper's docblock.
 */
export type ApiCtaButtons = CtaButtonsDto;

// ── Settings object + envelopes ────────────────────────────────────────

/**
 * The `settings` object for one page, minus `globalStyles`: the editor has no
 * control for it, so it is never read here and never sent — it is optional in
 * the PUT body, and omitting it leaves the stored value to the BE rather than
 * overwriting a seller's styles with invented defaults.
 */
export type ApiStorefrontSettings = Omit<StorefrontSettingsDataDto, 'globalStyles'>;

/** `data` payload of `GET`/`PUT`/`POST` on a single page. */
export type StorefrontSettingsPageData = StorefrontSettingsResponseDto;

/** `PUT update/:page` body — the bare settings object, no wrapper. */
export type UpdateStorefrontSettingsBody = UpdateStorefrontSettingsDto;
