'use client';

import { Share2, ShoppingCart } from 'lucide-react';
import { ButtonStyleTarget, type PreviewDevice } from '@/enums/storefront-settings.enum';
import styles from '@/styles/storefront-settings/preview-product.module.css';
import type { StorefrontSettings } from '@/types/storefront-settings.types';
import PreviewCtaButton from './PreviewCtaButton';

const ADD_TO_CART = 'Add to cart';
const SHARE = 'Share';

export interface ProductCtaStackProps {
  settings: StorefrontSettings;
  /**
   * Viewport the preview frame is showing. Both CTAs are styled per device, so
   * this selects which stored record is painted — the merchant sees the mobile
   * style by switching the preview, exactly as a shopper would.
   */
  device: PreviewDevice;
  /** Id of the shared "demonstration only" note. */
  describedBy: string;
  /**
   * Overrides the personalize CTA label. The product-page layout calls it
   * `Show Preview`, because the options are already on screen and the button
   * renders the result rather than opening an editor.
   */
  personalizeLabel?: string;
  onPersonalize?: () => void;
  /** Which CTA's style block is hovered, if any — outlines that button. */
  highlightedButton?: ButtonStyleTarget | null;
}

/**
 * The storefront call-to-action stack (design spec §6).
 *
 * Shared by both preview layouts — beneath the product copy in the modal
 * layout, beneath the option form in the product-page layout — so the styling
 * merchants control is applied in exactly one place.
 */
export default function ProductCtaStack({
  settings,
  device,
  describedBy,
  personalizeLabel,
  onPersonalize,
  highlightedButton,
}: ProductCtaStackProps) {
  const personalizedStyle = settings.personalizedButtonStyle[device];

  return (
    <div className={styles.ctaStack}>
      <PreviewCtaButton
        label={personalizeLabel ?? personalizedStyle.text}
        style={personalizedStyle}
        /* Alphas come from the same device's record as the style, so the
           preview shows this viewport's colours exactly as saved. */
        opacities={settings.personalizedButtonOpacity[device]}
        variant='primary'
        onPress={onPersonalize}
        describedBy={describedBy}
        isHighlighted={highlightedButton === ButtonStyleTarget.PERSONALIZED}
      />
      {/* `Add to cart` is inert storefront chrome with no style block, so no
          settings section can highlight it. */}
      <PreviewCtaButton
        label={ADD_TO_CART}
        icon={<ShoppingCart size={20} />}
        describedBy={describedBy}
      />
      {settings.showShareButton && (
        <PreviewCtaButton
          label={SHARE}
          style={settings.shareButtonStyle[device]}
          opacities={settings.shareButtonOpacity[device]}
          icon={<Share2 size={20} />}
          describedBy={describedBy}
          isHighlighted={highlightedButton === ButtonStyleTarget.SHARE}
        />
      )}
    </div>
  );
}
