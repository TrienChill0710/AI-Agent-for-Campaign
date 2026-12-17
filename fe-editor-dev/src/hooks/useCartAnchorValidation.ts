/**
 * "Validate on published theme" for the Cart Page edit-button anchor.
 *
 * Runs the merchant's selector against the cart preview DOM and reports the
 * result as a toast (Figma `644:82931` / `644:82940`) plus a button state.
 * A result belongs to the selector it was run for: editing the selector (or
 * the placement mode) makes it stale, so the status reads idle again — derived
 * at render rather than reset in an effect.
 */

import { type RefObject, useCallback, useState } from 'react';
import toast from '@/components/system/Toast/Toast';
import { CART_ITEM_ANCHOR_SELECTOR } from '@/constants/storefront-cart-settings.constant';
import { CartAnchorValidationStatus } from '@/enums/storefront-cart-settings.enum';
import { validateCartAnchorSelector } from '@/lib/storefront-settings/validate-cart-anchor-selector';
import type { CartPageSettings } from '@/types/storefront-cart-settings.types';

export interface UseCartAnchorValidationResult {
  status: CartAnchorValidationStatus;
  validate: () => void;
}

export default function useCartAnchorValidation(
  settings: CartPageSettings,
  previewRootRef: RefObject<HTMLElement | null>,
): UseCartAnchorValidationResult {
  // Trimmed, like the validator: surrounding whitespace never changes the result.
  const runKey = `${settings.editButtonPlacement}|${settings.anchorSelector.trim()}`;
  const [result, setResult] = useState<{ key: string; status: CartAnchorValidationStatus }>({
    key: runKey,
    status: CartAnchorValidationStatus.IDLE,
  });

  const validate = useCallback(() => {
    const root = previewRootRef.current;
    if (!root) return;

    const outcome = validateCartAnchorSelector(settings.anchorSelector, root);
    if (outcome.status === 'found') {
      const noun = outcome.count === 1 ? 'anchor' : 'anchors';
      toast.success('Selector validated', `Found ${outcome.count} safe cart-item ${noun}.`);
      setResult({ key: runKey, status: CartAnchorValidationStatus.VALIDATED });
      return;
    }

    toast.danger(
      'Selector not found',
      outcome.status === 'invalid-syntax'
        ? `Enter a valid CSS selector, e.g. ${CART_ITEM_ANCHOR_SELECTOR}.`
        : "We couldn't find this selector in the cart preview.",
    );
    setResult({ key: runKey, status: CartAnchorValidationStatus.FAILED });
  }, [settings.anchorSelector, runKey, previewRootRef]);

  const status = result.key === runKey ? result.status : CartAnchorValidationStatus.IDLE;
  return { status, validate };
}
