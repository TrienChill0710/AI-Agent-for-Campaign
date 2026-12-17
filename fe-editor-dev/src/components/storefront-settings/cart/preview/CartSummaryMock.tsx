import { CART_MOCK_CURRENCY } from '@/constants/storefront-cart-settings.constant';
import styles from '@/styles/storefront-settings/cart-preview.module.css';
import { formatCurrency } from '@/utils/pricing.util';

export interface CartSummaryMockProps {
  /** Cart total; the mock has no discounts, so subtotal and total match. */
  total: number;
}

/**
 * Cart totals and the storefront's Check out CTA (Figma `608:75158`).
 *
 * Entirely inert: a stand-in for the theme's own summary, nothing here is
 * reachable or actionable from the editor.
 */
export default function CartSummaryMock({ total }: CartSummaryMockProps) {
  const amount = formatCurrency(total);

  return (
    <div className={styles.summary}>
      <div className={styles.summaryRow}>
        <span className={styles.subtotalLabel}>Subtotal</span>
        <span className={styles.subtotalValue}>{amount}</span>
      </div>
      <div className={styles.summaryRow}>
        <span className={styles.totalLabel}>Total</span>
        <span className={styles.totalValue}>
          <span className={styles.currency}>{CART_MOCK_CURRENCY}</span>
          <span className={styles.totalAmount}>{amount}</span>
        </span>
      </div>
      <p className={styles.taxNote}>Taxes and shipping calculated at checkout.</p>
      <span className={`${styles.checkout} cart__checkout`}>Check out</span>
    </div>
  );
}
