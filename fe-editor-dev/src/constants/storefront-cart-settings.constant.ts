/**
 * Storefront Settings — Cart Page constants (Figma `648:114795`).
 */

/**
 * Class of the cart-item element the edit button anchors to. The cart mock
 * carries it and the anchor field suggests it, so the Figma example selector
 * validates against the preview exactly as it would on a typical theme.
 */
export const CART_ITEM_ANCHOR_CLASS = 'cart-item__details';
export const CART_ITEM_ANCHOR_SELECTOR = `.${CART_ITEM_ANCHOR_CLASS}`;

/** Save tooltip on the Cart tab — the BE has no cart endpoint yet. */
export const CART_SAVE_DISABLED_REASON = "Cart settings can't be saved yet.";

/** Demo line item drawn in the cart preview (Figma `608:75091`). */
export const CART_MOCK_ITEM = {
  name: 'Sculptural Lounge Chair',
  variant: 'Natural oak / Bouclé ivory',
  names: 'Names: Mia & Oliver',
  layout: 'Layout: Family',
  unitPrice: 1280,
} as const;

export const CART_MOCK_CURRENCY = 'USD';
