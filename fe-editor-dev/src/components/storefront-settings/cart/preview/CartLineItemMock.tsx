'use client';

import { Minus, Pen, Plus } from 'lucide-react';
import cartChairPreview from '@/assets/images/storefront-settings/cart-lounge-chair-preview.jpg';
import {
  CART_ITEM_ANCHOR_CLASS,
  CART_MOCK_ITEM,
} from '@/constants/storefront-cart-settings.constant';
import {
  CartEditButtonPlacement,
  CartEditButtonPosition,
} from '@/enums/storefront-cart-settings.enum';
import { resolveCartLabel } from '@/lib/storefront-settings/resolve-cart-label-with-default-fallback';
import styles from '@/styles/storefront-settings/cart-preview.module.css';
import HighlightRingFrame from './HighlightRingFrame';
import type { CartPageSettings } from '@/types/storefront-cart-settings.types';
import { formatCurrency } from '@/utils/pricing.util';
import { staticImageSrc } from '@/utils/static-image-src.util';

const chairSrc = staticImageSrc(cartChairPreview);
const MIN_QUANTITY = 1;

export interface CartLineItemMockProps {
  settings: CartPageSettings;
  isMobile: boolean;
  /** Demo-only quantity, owned by the pane so the totals follow it. */
  quantity: number;
  onQuantityChange: (quantity: number) => void;
  onEditClick: () => void;
  /** Traces the edit button while a sidebar control governing it is hovered. */
  isEditButtonHighlighted?: boolean;
}

/**
 * The cart line item, with the "Edit personalization" link the settings place.
 *
 * Class names follow a typical theme (`cart-item__details`, …) on purpose: the
 * placement validator runs the merchant's selector against this DOM, so the
 * Figma example selector resolves here as it would on a theme.
 */
export default function CartLineItemMock({
  settings,
  isMobile,
  quantity,
  onQuantityChange,
  onEditClick,
  isEditButtonHighlighted = false,
}: CartLineItemMockProps) {
  const isManual = settings.editButtonPlacement === CartEditButtonPlacement.MANUAL;

  /* The ring wrapper is always present (transparent border), so switching the
     highlight on never shifts the link — the Product CTAs' pattern. */
  const editLink = settings.showEditButton && (
    <HighlightRingFrame isHighlighted={isEditButtonHighlighted} className={styles.editLinkFrame}>
      <button type='button' className={styles.editLink} onClick={onEditClick}>
        <Pen size={16} aria-hidden />
        {resolveCartLabel(settings, 'editButtonLabel')}
      </button>
    </HighlightRingFrame>
  );

  /* Manual placement draws the link around the anchor per `CTA position`;
     auto keeps it where the design's auto-detect puts it — under the details,
     beside the quantity on desktop. */
  const placesBefore =
    settings.editButtonPosition === CartEditButtonPosition.ABOVE ||
    settings.editButtonPosition === CartEditButtonPosition.LEFT;
  const anchorGroup = (
    <div
      className={styles.anchorGroup}
      data-position={isManual ? settings.editButtonPosition : undefined}
    >
      {isManual && placesBefore && editLink}
      <div className={`${styles.details} ${CART_ITEM_ANCHOR_CLASS}`}>
        <p className={styles.itemName}>{CART_MOCK_ITEM.name}</p>
        <p className={styles.itemMeta}>{CART_MOCK_ITEM.variant}</p>
        <div className={`${styles.itemMeta} ${styles.itemMetaRow}`}>
          <span>{CART_MOCK_ITEM.names}</span>
          <span>{CART_MOCK_ITEM.layout}</span>
        </div>
      </div>
      {isManual && !placesBefore && editLink}
      {!isManual && isMobile && editLink}
    </div>
  );

  const price = (
    <span className={`${styles.price} cart-item__price`}>
      {formatCurrency(CART_MOCK_ITEM.unitPrice)}
    </span>
  );

  const quantityControl = (
    <div className={`${styles.quantity} cart-item__quantity`}>
      <button
        type='button'
        className={styles.quantityButton}
        data-variant='minus'
        aria-label='Decrease quantity'
        disabled={quantity <= MIN_QUANTITY}
        onClick={() => onQuantityChange(Math.max(MIN_QUANTITY, quantity - 1))}
      >
        <Minus size={19} aria-hidden />
      </button>
      <span className={styles.quantityValue}>{quantity}</span>
      <button
        type='button'
        className={styles.quantityButton}
        aria-label='Increase quantity'
        onClick={() => onQuantityChange(quantity + 1)}
      >
        <Plus size={19} aria-hidden />
      </button>
    </div>
  );

  return (
    <div className={`${styles.item} cart-item`}>
      {/* biome-ignore lint/performance/noImgElement: static mock asset; next/image breaks the preview under tests (see ProductArtwork) */}
      <img
        className={`${styles.itemImage} cart-item__image`}
        src={chairSrc}
        alt={CART_MOCK_ITEM.name}
      />

      <div className={styles.itemBody}>
        {isMobile ? (
          <>
            {anchorGroup}
            <div className={styles.itemBottom}>
              {price}
              {quantityControl}
            </div>
          </>
        ) : (
          <>
            <div className={styles.itemTop}>
              {anchorGroup}
              {price}
            </div>
            <div className={styles.itemBottom}>
              {/* Holds the row's left edge even with no link, so the quantity
                  stays right-aligned. */}
              <span>{!isManual && editLink}</span>
              {quantityControl}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
