/**
 * Which live-preview element a hovered settings section governs.
 *
 * Hovering a section in the sidebar traces the matching preview element with a
 * rotating gradient border, so the merchant can see what that section affects
 * before changing it.
 *
 * Ephemeral pointer state — deliberately NOT part of `StorefrontSettings`, so
 * it can never be saved.
 */

import type { ButtonStyleTarget } from '@/enums/storefront-settings.enum';

/**
 * The product artwork frame, governed by the `Sticky preview` section.
 *
 * A distinct string rather than a member of `ButtonStyleTarget`: the artwork is
 * not a button, and reusing that enum would imply it has a `ButtonStyle`.
 */
export const PREVIEW_HIGHLIGHT_ARTWORK = 'artwork';

/**
 * What the `Preview with upload image` section governs: the buyer's photo row
 * and the popup's artwork.
 *
 * Lights both, because the section reaches its subject through two elements.
 * The photo row carries the `Edit` button that opens the image editor, and that
 * editor is behind a click — so the row is the only part of it on screen while
 * the merchant is hovering the sidebar. The popup's product shot is what the
 * edited photo is placed onto.
 *
 * Distinct from `PREVIEW_HIGHLIGHT_ARTWORK`: that one traces the storefront's
 * own product shot, which the popup covers. Only one of the two can be visible
 * at a time, so sharing a single value would light the hidden one.
 */
export const PREVIEW_HIGHLIGHT_UPLOAD_ARTWORK = 'upload-artwork';

/**
 * The personalization option form, governed by every section on the `Option
 * styles` screen.
 *
 * One target for the whole screen rather than one per section: each section
 * there styles some part of the same form, and the design traces the form as a
 * whole (see the reference frame's gradient border around the option panel).
 *
 * Only lights the popup's form, not the product-page column: the option-styles
 * reference is the modal, and the two layouts never render at once.
 */
export const PREVIEW_HIGHLIGHT_OPTION_FORM = 'option-form';

/**
 * The buyer's swatch chips — the size row and the pattern row — governed by the
 * `Swatch option` section.
 *
 * Distinct from `PREVIEW_HIGHLIGHT_OPTION_FORM`: that section paints the form's
 * own surface, while this one sizes and shapes the chips *inside* it. Each chip
 * is ringed individually, since the section styles the chips rather than the row
 * that holds them.
 */
export const PREVIEW_HIGHLIGHT_SWATCHES = 'swatches';

/**
 * The buyer's `Select type` swatches, governed by the `Tooltip type` section.
 *
 * Distinct from `PREVIEW_HIGHLIGHT_SWATCHES`: that section shapes and sizes
 * every chip, including the size row, while the tooltip belongs to the pattern
 * swatches alone — those are the options a shopper hovers to read one. Lighting
 * the size chips too would point at a row the tooltip never reaches.
 */
export const PREVIEW_HIGHLIGHT_TOOLTIP = 'tooltip';

/**
 * A highlight target: the storefront artwork, the popup's artwork, the option
 * form, the swatch chips, the `Select type` swatches, one of the two CTA
 * buttons, or `null` when nothing is hovered.
 *
 * Keyed by `ButtonStyleTarget` for the buttons so a section and the CTA it
 * styles cannot drift apart — both derive from the same enum the style writer
 * already uses.
 */
export type PreviewHighlightTarget =
  | typeof PREVIEW_HIGHLIGHT_ARTWORK
  | typeof PREVIEW_HIGHLIGHT_UPLOAD_ARTWORK
  | typeof PREVIEW_HIGHLIGHT_OPTION_FORM
  | typeof PREVIEW_HIGHLIGHT_SWATCHES
  | typeof PREVIEW_HIGHLIGHT_TOOLTIP
  | ButtonStyleTarget
  | null;
