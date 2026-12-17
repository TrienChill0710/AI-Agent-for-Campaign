'use client';

import { type Ref, useState } from 'react';
import PreviewPaneHeader from '@/components/storefront-settings/preview/PreviewPaneHeader';
import StorefrontHeaderMock from '@/components/storefront-settings/preview/StorefrontHeaderMock';
import { CART_MOCK_ITEM } from '@/constants/storefront-cart-settings.constant';
import { CartPreviewHighlight } from '@/enums/storefront-cart-settings.enum';
import { PreviewDevice } from '@/enums/storefront-settings.enum';
import styles from '@/styles/storefront-settings/cart-preview.module.css';
import paneStyles from '@/styles/storefront-settings/preview-pane.module.css';
import type { CartPageSettings } from '@/types/storefront-cart-settings.types';
import CartEditorPreview from './CartEditorPreview';
import CartLineItemMock from './CartLineItemMock';
import CartSummaryMock from './CartSummaryMock';

export interface CartPreviewPaneProps {
  settings: CartPageSettings;
  /** Receives the cart mock root — the DOM the anchor validator queries. */
  cartRootRef: Ref<HTMLDivElement>;
  /** Preview button to trace with the highlight ring, or `null`. */
  highlightTarget: CartPreviewHighlight | null;
}

/**
 * Cart Page live preview (Figma `608:75584`).
 *
 * A pure view of `settings`; device, quantity and the open editor are local
 * preview state, never saved. The device toggle is the Product pane's header,
 * so both tabs share one control.
 */
export default function CartPreviewPane({
  settings,
  cartRootRef,
  highlightTarget,
}: CartPreviewPaneProps) {
  const [device, setDevice] = useState<PreviewDevice>(PreviewDevice.DESKTOP);
  const [quantity, setQuantity] = useState(1);
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const isMobile = device === PreviewDevice.MOBILE;

  /* The editor is reachable only through the edit link, so hiding the link
     closes it for good — reset, not just masked, or switching the link back on
     would reopen an editor nobody clicked. Adjusted during render rather than in
     an effect, so no frame paints the stale editor. */
  if (isEditorOpen && !settings.showEditButton) {
    setIsEditorOpen(false);
  }

  return (
    <div className={paneStyles.pane} data-device={device}>
      <PreviewPaneHeader device={device} onDeviceChange={setDevice} />

      <div className={styles.stage} data-device={device}>
        <div className={styles.scroller}>
          <div className={`${styles.frame} cart`} ref={cartRootRef}>
            <StorefrontHeaderMock />
            <div className={styles.content}>
              <div className={styles.heading}>
                <p className={styles.title}>Your cart</p>
                <span className={styles.itemCount}>{quantity} ITEMS</span>
              </div>
              <CartLineItemMock
                settings={settings}
                isMobile={isMobile}
                quantity={quantity}
                onQuantityChange={setQuantity}
                onEditClick={() => setIsEditorOpen(true)}
                isEditButtonHighlighted={highlightTarget === CartPreviewHighlight.EDIT_BUTTON}
              />
              <CartSummaryMock total={CART_MOCK_ITEM.unitPrice * quantity} />
            </div>
          </div>
        </div>

        {isEditorOpen && (
          <CartEditorPreview
            settings={settings}
            device={device}
            onClose={() => setIsEditorOpen(false)}
            isSaveButtonHighlighted={highlightTarget === CartPreviewHighlight.SAVE_BUTTON}
          />
        )}
      </div>
    </div>
  );
}
