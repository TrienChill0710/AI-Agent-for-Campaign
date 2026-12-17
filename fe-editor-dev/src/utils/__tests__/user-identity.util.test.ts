import { describe, expect, it } from 'vitest';
import { getShopName, getUserInitials } from '@/utils/user-identity.util';

describe('getShopName', () => {
  it('strips the Shopify suffix', () => {
    expect(getShopName('happy-art.myshopify.com')).toBe('happy-art');
  });

  it('strips a protocol prefix', () => {
    expect(getShopName('https://happy-art.myshopify.com')).toBe('happy-art');
  });

  it('strips a trailing path', () => {
    expect(getShopName('happy-art.myshopify.com/admin')).toBe('happy-art');
  });

  it('ignores casing on the suffix', () => {
    expect(getShopName('happy-art.MyShopify.com')).toBe('happy-art');
  });

  it('leaves a bare store name untouched', () => {
    expect(getShopName('makeit')).toBe('makeit');
  });

  it('returns empty for missing input', () => {
    expect(getShopName(undefined)).toBe('');
    expect(getShopName(null)).toBe('');
    expect(getShopName('')).toBe('');
  });
});

describe('getUserInitials', () => {
  it('takes one letter from each of the first two words', () => {
    expect(getUserInitials('happy-art.myshopify.com')).toBe('HA');
  });

  it('splits on underscores, dots and spaces too', () => {
    expect(getUserInitials('happy_art.myshopify.com')).toBe('HA');
    expect(getUserInitials('happy art.myshopify.com')).toBe('HA');
  });

  it('uses the first two characters of a single-word store', () => {
    expect(getUserInitials('makeit.myshopify.com')).toBe('MA');
  });

  it('ignores words past the second', () => {
    expect(getUserInitials('happy-art-studio.myshopify.com')).toBe('HA');
  });

  it('handles a single-character store name', () => {
    expect(getUserInitials('x.myshopify.com')).toBe('X');
  });

  it('returns empty when the domain is missing', () => {
    expect(getUserInitials(undefined)).toBe('');
    expect(getUserInitials('')).toBe('');
  });
});
