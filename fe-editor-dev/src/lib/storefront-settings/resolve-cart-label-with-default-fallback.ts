/**
 * Copy the cart preview paints for a `Text & labels` field.
 *
 * A cleared field falls back to its default (the field's placeholder), so the
 * preview never draws an empty button or an unnamed dialog.
 */

import {
  type CartPageSettings,
  DEFAULT_CART_PAGE_SETTINGS,
} from '@/types/storefront-cart-settings.types';

export type CartLabelKey = 'editButtonLabel' | 'editorTitle' | 'saveButtonLabel';

export function resolveCartLabel(settings: CartPageSettings, key: CartLabelKey): string {
  return settings[key].trim() || DEFAULT_CART_PAGE_SETTINGS[key];
}
