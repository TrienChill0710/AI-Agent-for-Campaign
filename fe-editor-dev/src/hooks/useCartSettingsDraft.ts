/**
 * The editable Cart Page settings draft.
 *
 * Unlike `useStorefrontSettingsDraft` there is no server record to seed from —
 * the BE has no cart endpoint yet — so the draft starts from the Figma defaults
 * and `isDirty` compares against them. The draft outlives tab switches; only
 * leaving the page (guarded) drops it.
 */

import { useCallback, useMemo, useState } from 'react';
import {
  type CartPageSettings,
  DEFAULT_CART_PAGE_SETTINGS,
} from '@/types/storefront-cart-settings.types';

export interface UseCartSettingsDraftResult {
  draft: CartPageSettings;
  /** The draft differs from the defaults it was seeded from. */
  isDirty: boolean;
  updateSetting: <K extends keyof CartPageSettings>(key: K, value: CartPageSettings[K]) => void;
}

export default function useCartSettingsDraft(): UseCartSettingsDraftResult {
  const [draft, setDraft] = useState<CartPageSettings>(DEFAULT_CART_PAGE_SETTINGS);

  const updateSetting = useCallback(
    <K extends keyof CartPageSettings>(key: K, value: CartPageSettings[K]) => {
      setDraft((prev) => (prev[key] === value ? prev : { ...prev, [key]: value }));
    },
    [],
  );

  /* The record is flat and every value is a primitive, so a key-wise strict
     compare is a complete equality check. */
  const isDirty = useMemo(
    () =>
      (Object.keys(DEFAULT_CART_PAGE_SETTINGS) as (keyof CartPageSettings)[]).some(
        (key) => draft[key] !== DEFAULT_CART_PAGE_SETTINGS[key],
      ),
    [draft],
  );

  return { draft, isDirty, updateSetting };
}
