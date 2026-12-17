/**
 * Storefront Settings — enumerated setting values.
 *
 * Every setting with a fixed, defined value set lives here rather than as a
 * string-literal union, so call sites reference a named member
 * (`PreviewStyle.MODAL`) instead of repeating a bare string.
 *
 * The wire-facing members below are **string-literal unions typed against the
 * generated DTOs**, not TS `enum`s: the DTOs in `@/lib/api/types.gen` declare
 * these fields as literal unions, and a TS `enum` is not assignable to one, so
 * the mappers would need a cast on every field. Declaring them as
 * `satisfies`-checked const objects keeps the `PreviewStyle.MODAL` call-site
 * ergonomics *and* makes a BE value rename a compile error here rather than a
 * runtime rejection at save time.
 *
 * Values are the Storefront Settings API wire format — sent and received
 * verbatim by `/api/storefront-settings`. Source of truth: the generated DTOs.
 *
 * Screens/controls that never reach the wire (`PreviewDevice`, `SettingsScreen`,
 * `EditImageAction`, …) stay plain `enum`s further down.
 */

import type {
  BorderWidthDto,
  CornerRadiusDto,
  OptionFormLocationDto,
  PersonalizationOpenDto,
  SwatchOptionDto,
  SwatchSizeDto,
  TooltipDto,
  ZoomSettingsDto,
} from '@/lib/api/types.gen';

/** How the personalize editor is presented to buyers (design spec §5.1). */
export const PreviewStyle = {
  MODAL: 'modal_preview',
  PRODUCT_PAGE: 'product_page_preview',
} as const satisfies Record<string, PersonalizationOpenDto['desktop']>;
export type PreviewStyle = (typeof PreviewStyle)[keyof typeof PreviewStyle];

/** Zoom behavior applied to the product preview (design spec §5.1). */
export const ZoomMode = {
  NONE: 'no_zoom',
  HOVER: 'zoom_on_hover',
  CLICK: 'zoom_on_click',
} as const satisfies Record<string, ZoomSettingsDto['mode']>;
export type ZoomMode = (typeof ZoomMode)[keyof typeof ZoomMode];

/** Shape of a colour/pattern swatch option (design spec §5.2). */
export const SwatchType = {
  SQUARE: 'square',
  CIRCLE: 'circle',
  ROUND: 'round',
} as const satisfies Record<string, SwatchOptionDto['type']>;
export type SwatchType = (typeof SwatchType)[keyof typeof SwatchType];

/** Swatch footprint; `CUSTOM` unlocks `swatchCustomSize` (design spec §5.2). */
export const SwatchSize = {
  SMALL: 'small',
  MEDIUM: 'medium',
  LARGE: 'large',
  CUSTOM: 'custom',
} as const satisfies Record<string, SwatchSizeDto['type']>;
export type SwatchSize = (typeof SwatchSize)[keyof typeof SwatchSize];

/** What a swatch shows on hover; `CUSTOM_TEXT` unlocks `tooltipPlaceholder`. */
export const TooltipType = {
  NONE: 'no_tooltip',
  OPTION_VALUE: 'option_value',
  CUSTOM_TEXT: 'custom_text',
} as const satisfies Record<string, TooltipDto['type']>;
export type TooltipType = (typeof TooltipType)[keyof typeof TooltipType];

/** Where personalization fields sit relative to the product form. */
export const FieldPlacement = {
  AUTO: 'auto',
  INSIDE_FORM: 'inside_form',
  BEFORE_FORM: 'before_form',
  AFTER_FORM: 'after_form',
} as const satisfies Record<string, OptionFormLocationDto['mode']>;
export type FieldPlacement = (typeof FieldPlacement)[keyof typeof FieldPlacement];

/** Button border preset; `CUSTOM` unlocks the numeric width (spec §5.3). */
export const BorderWidthMode = {
  NONE: 'none',
  CUSTOM: 'custom',
} as const satisfies Record<string, BorderWidthDto['type']>;
export type BorderWidthMode = (typeof BorderWidthMode)[keyof typeof BorderWidthMode];

/** Button radius preset; `CUSTOM` unlocks the numeric radius (spec §5.3). */
export const CornerRadiusMode = {
  SQUARE: 'square',
  ROUNDED: 'rounded',
  PILL: 'pill',
  CUSTOM: 'custom',
} as const satisfies Record<string, CornerRadiusDto['type']>;
export type CornerRadiusMode = (typeof CornerRadiusMode)[keyof typeof CornerRadiusMode];

/** Which viewport the live preview pane renders (design spec §6). */
export enum PreviewDevice {
  DESKTOP = 'desktop',
  MOBILE = 'mobile',
}

/**
 * Sidebar navigation state.
 *
 * The sidebar is a drill-in menu, not a tab bar: `MENU` lists the three
 * behaviors and each other member is the screen one of them opens
 * (Figma `190:233693` → `190:234346` / `184:129322` / `190:191054`).
 */
export enum SettingsScreen {
  MENU = 'menu',
  PREVIEW_INTERACTION = 'preview-interaction',
  OPTION_STYLES = 'option-styles',
  CTA_BUTTONS = 'cta-buttons',
}

/** Which `ButtonStyle` instance a control edits (design spec §5.3 / §5.4). */
export enum ButtonStyleTarget {
  SHARE = 'shareButtonStyle',
  PERSONALIZED = 'personalizedButtonStyle',
}

/**
 * One transform step from the `Edit image` toolbar, in the order Figma
 * `179:97051` paints them.
 *
 * An enum rather than a union because each value is written in two places — the
 * toolbar's button table and the reducer that applies it — and the reducer's
 * `default` arm swallows an unknown action silently, so a typo would be a
 * no-op rather than an error.
 */
export enum EditImageAction {
  MOVE_LEFT = 'moveLeft',
  MOVE_RIGHT = 'moveRight',
  MOVE_DOWN = 'moveDown',
  MOVE_UP = 'moveUp',
  ZOOM_IN = 'zoomIn',
  ZOOM_OUT = 'zoomOut',
  ROTATE_CCW = 'rotateCcw',
  ROTATE_CW = 'rotateCw',
}

/** Which handle started a direct-manipulation gesture on the artwork. */
export enum EditGesture {
  MOVE = 'move',
  RESIZE = 'resize',
  ROTATE = 'rotate',
}

/**
 * The four corner grips on the selection box, in the order
 * `ImageEditCanvas` paints them (Figma `336:70120`–`336:70123`).
 *
 * Each value doubles as a CSS-module class name, so the set is load-bearing in
 * both the markup and `image-edit-canvas.module.css`.
 */
export enum GripCorner {
  TOP_LEFT = 'topLeft',
  TOP_RIGHT = 'topRight',
  BOTTOM_LEFT = 'bottomLeft',
  BOTTOM_RIGHT = 'bottomRight',
}
