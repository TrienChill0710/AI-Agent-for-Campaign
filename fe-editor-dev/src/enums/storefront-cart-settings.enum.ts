/**
 * Storefront Settings — Cart Page enumerated values (Figma `648:114795`).
 *
 * Plain `enum`s, unlike the wire-typed const objects in
 * `storefront-settings.enum.ts`: the BE has no cart DTO yet, so there is no
 * generated union to check against. When the cart endpoint ships, convert these
 * to `satisfies`-checked const objects against its DTO.
 */

/** How the cart "Edit personalization" editor opens on desktop. */
export enum CartDesktopEditorLayout {
  MODAL = 'modal',
  SIDE_DRAWER = 'side_drawer',
}

/** How the cart "Edit personalization" editor opens on mobile. */
export enum CartMobileEditorLayout {
  MODAL = 'modal',
  BOTTOM_SHEET = 'bottom_sheet',
}

/** Where the edit button is anchored on each cart item. */
export enum CartEditButtonPlacement {
  AUTO = 'auto',
  MANUAL = 'manual',
}

/** Side of the manual anchor the edit button is placed on. */
export enum CartEditButtonPosition {
  ABOVE = 'above',
  BELOW = 'below',
  LEFT = 'left',
  RIGHT = 'right',
}

/** Result of the last "Validate on published theme" run. */
export enum CartAnchorValidationStatus {
  IDLE = 'idle',
  VALIDATED = 'validated',
  FAILED = 'failed',
}

/**
 * Preview button a hovered Cart settings control governs — traced with the
 * Product page's gradient ring. Ephemeral pointer state, never saved.
 */
export enum CartPreviewHighlight {
  EDIT_BUTTON = 'edit-button',
  SAVE_BUTTON = 'save-button',
}
