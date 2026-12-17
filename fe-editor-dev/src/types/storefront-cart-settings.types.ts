/**
 * Storefront Settings — Cart Page settings (Figma `648:114795`).
 *
 * FE-only for now: the BE serves `product` alone, so this record lives as a
 * local draft and is never sent. The shape mirrors what the cart DTO is
 * expected to carry, so wiring Save later is a mapper + service call.
 */

import {
  CartDesktopEditorLayout,
  CartEditButtonPlacement,
  CartEditButtonPosition,
  CartMobileEditorLayout,
} from '@/enums/storefront-cart-settings.enum';

export interface CartPageSettings {
  /** Shows the "Edit personalization" link on personalized cart items. */
  showEditButton: boolean;
  desktopEditorLayout: CartDesktopEditorLayout;
  mobileEditorLayout: CartMobileEditorLayout;
  editButtonPlacement: CartEditButtonPlacement;
  /** CSS selector of the cart-item element the button anchors to (manual only). */
  anchorSelector: string;
  /** Side of the anchor the button sits on (manual only). */
  editButtonPosition: CartEditButtonPosition;
  editButtonLabel: string;
  editorTitle: string;
  saveButtonLabel: string;
}

/** Defaults — copy and selections as drawn in Figma `608:77021` / `635:72504`. */
export const DEFAULT_CART_PAGE_SETTINGS: CartPageSettings = {
  showEditButton: false,
  desktopEditorLayout: CartDesktopEditorLayout.MODAL,
  mobileEditorLayout: CartMobileEditorLayout.MODAL,
  editButtonPlacement: CartEditButtonPlacement.AUTO,
  anchorSelector: '',
  editButtonPosition: CartEditButtonPosition.ABOVE,
  editButtonLabel: 'Edit personalization',
  editorTitle: 'Edit your personalization',
  saveButtonLabel: 'Save changes',
};
