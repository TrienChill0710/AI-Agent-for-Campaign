'use client';

import type { ButtonStyleTarget, PreviewDevice } from '@/enums/storefront-settings.enum';
import styles from '@/styles/storefront-settings/preview-product.module.css';
import type { StorefrontSettings } from '@/types/storefront-settings.types';
import ProductCtaStack from './ProductCtaStack';

/** Sample product copy from the design (spec §6). */
const EYEBROW = 'PERSONALISED PILLOW';
const TITLE = "Personalised Daddy/Grandad's Lion Gang Pillow";
const PRICE = '£18.45';
const COMPARE_PRICE = '£44.95';

export interface ProductDetailsProps {
  settings: StorefrontSettings;
  /** Viewport being previewed; selects which per-device CTA style is painted. */
  device: PreviewDevice;
  /** Id of the shared "demonstration only" note. */
  describedBy: string;
  onPersonalize?: () => void;
  /** Which CTA's style block is hovered, if any — outlines that button. */
  highlightedButton?: ButtonStyleTarget | null;
}

/**
 * Product copy and the call-to-action stack (design spec §6).
 *
 * The personalize label and both button styles come from settings, so editing
 * them on the left updates this immediately. `Share` is present only while
 * `showShareButton` is on.
 */
export default function ProductDetails({
  settings,
  device,
  describedBy,
  onPersonalize,
  highlightedButton,
}: ProductDetailsProps) {
  return (
    <div className={styles.details}>
      <span className={styles.eyebrow}>{EYEBROW}</span>
      <h3 className={styles.title}>{TITLE}</h3>

      <p className={styles.prices}>
        <span className={styles.price}>{PRICE}</span>
        <s className={styles.comparePrice}>{COMPARE_PRICE}</s>
      </p>

      <ProductCtaStack
        settings={settings}
        device={device}
        describedBy={describedBy}
        onPersonalize={onPersonalize}
        highlightedButton={highlightedButton}
      />
    </div>
  );
}
