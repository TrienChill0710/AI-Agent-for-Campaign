import { Menu, Search, ShoppingCart, User } from 'lucide-react';
import styles from '@/styles/storefront-settings/preview-product.module.css';

/** Static storefront chrome from the design (spec §6). */
const BRAND = 'MAKERS';
const NAV_LABEL = 'NEW ARRIVALS';
const CART_COUNT = 4;

/**
 * The storefront's own header, reproduced inside the preview.
 *
 * Entirely inert: the icons are decorative and the nav is a plain list, not
 * links — nothing here should be reachable or actionable from the editor.
 */
export default function StorefrontHeaderMock() {
  return (
    <div className={styles.header}>
      <Menu size={20} aria-hidden className={styles.headerIcon} />
      <span className={styles.brand}>{BRAND}</span>
      <span className={styles.navLabel}>{NAV_LABEL}</span>

      <span className={styles.headerActions}>
        <Search size={20} aria-hidden className={styles.headerIcon} />
        <User size={20} aria-hidden className={styles.headerIcon} />
        <span className={styles.cart}>
          <ShoppingCart size={20} aria-hidden className={styles.headerIcon} />
          <span className={styles.cartCount}>{CART_COUNT}</span>
        </span>
      </span>
    </div>
  );
}
