import { describe, expect, it } from 'vitest';
import { withCount } from '@/utils/assetSearch.util';

describe('withCount', () => {
  it('keeps 0 and 1 singular', () => {
    expect(withCount(0, 'clipart')).toBe('0 clipart');
    expect(withCount(1, 'collection')).toBe('1 collection');
  });

  it('pluralises from 2 up', () => {
    expect(withCount(2, 'color')).toBe('2 colors');
  });
});
