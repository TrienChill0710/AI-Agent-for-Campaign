import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { DEFAULT_CART_PAGE_SETTINGS } from '@/types/storefront-cart-settings.types';
import useCartSettingsDraft from '../useCartSettingsDraft';

describe('useCartSettingsDraft', () => {
  it('starts clean from the design defaults', () => {
    const { result } = renderHook(() => useCartSettingsDraft());

    expect(result.current.draft).toEqual(DEFAULT_CART_PAGE_SETTINGS);
    expect(result.current.isDirty).toBe(false);
  });

  it('becomes dirty on an edit and clean again when the edit is undone by hand', () => {
    const { result } = renderHook(() => useCartSettingsDraft());

    act(() => result.current.updateSetting('showEditButton', true));
    expect(result.current.draft.showEditButton).toBe(true);
    expect(result.current.isDirty).toBe(true);

    act(() => result.current.updateSetting('showEditButton', false));
    expect(result.current.isDirty).toBe(false);
  });
});
