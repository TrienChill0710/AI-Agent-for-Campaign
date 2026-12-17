import { describe, expect, it } from 'vitest';
import { resolveCartLabel } from '@/lib/storefront-settings/resolve-cart-label-with-default-fallback';
import {
  type CartPageSettings,
  DEFAULT_CART_PAGE_SETTINGS,
} from '@/types/storefront-cart-settings.types';

function settings(overrides: Partial<CartPageSettings> = {}): CartPageSettings {
  return { ...DEFAULT_CART_PAGE_SETTINGS, ...overrides };
}

describe('resolveCartLabel', () => {
  it('returns the merchant copy as typed', () => {
    expect(resolveCartLabel(settings({ saveButtonLabel: 'Lưu' }), 'saveButtonLabel')).toBe('Lưu');
  });

  it('falls back to the default when the field is cleared', () => {
    expect(resolveCartLabel(settings({ saveButtonLabel: '' }), 'saveButtonLabel')).toBe(
      'Save changes',
    );
  });

  it('treats whitespace-only copy as cleared', () => {
    expect(resolveCartLabel(settings({ editorTitle: '   ' }), 'editorTitle')).toBe(
      'Edit your personalization',
    );
    expect(resolveCartLabel(settings({ editButtonLabel: '\t' }), 'editButtonLabel')).toBe(
      'Edit personalization',
    );
  });
});
