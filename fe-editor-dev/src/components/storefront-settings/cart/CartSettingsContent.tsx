'use client';

import { useRef, useState } from 'react';
import type { CartPreviewHighlight } from '@/enums/storefront-cart-settings.enum';
import useCartAnchorValidation from '@/hooks/useCartAnchorValidation';
import styles from '@/styles/storefront-settings/settings-shell.module.css';
import type { CartPageSettings } from '@/types/storefront-cart-settings.types';
import CartSettingsSidebar from './CartSettingsSidebar';
import CartPreviewPane from './preview/CartPreviewPane';

export interface CartSettingsContentProps {
  settings: CartPageSettings;
  onChange: <K extends keyof CartPageSettings>(key: K, value: CartPageSettings[K]) => void;
}

/**
 * Cart Page content card: sidebar + live preview.
 *
 * Owns what crosses the two panes: the anchor validation (button in the
 * sidebar, DOM in the preview) and the hover highlight (control in the sidebar,
 * ring on the preview button it governs — same cue as the Product tab).
 */
export default function CartSettingsContent({ settings, onChange }: CartSettingsContentProps) {
  const cartRootRef = useRef<HTMLDivElement>(null);
  const { status, validate } = useCartAnchorValidation(settings, cartRootRef);
  const [highlightTarget, setHighlightTarget] = useState<CartPreviewHighlight | null>(null);

  return (
    <div className={styles.content}>
      <CartSettingsSidebar
        settings={settings}
        onChange={onChange}
        validationStatus={status}
        onValidate={validate}
        onHighlightChange={setHighlightTarget}
      />

      <div className={styles.preview}>
        <CartPreviewPane
          settings={settings}
          cartRootRef={cartRootRef}
          highlightTarget={highlightTarget}
        />
      </div>
    </div>
  );
}
