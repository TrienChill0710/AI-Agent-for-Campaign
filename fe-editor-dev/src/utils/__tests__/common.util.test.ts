import { describe, expect, it } from 'vitest';
import { generateId } from '@makeit-pod/core/shared/id';
import { matchesFilter, checkMaxFileSize, formatPagination, getOrder } from '@/utils/common.util';

// US-004 — Template filter helper

describe('matchesFilter (US-004)', () => {
  it('returns true when filterValues is undefined', () => {
    expect(matchesFilter('t-shirt', undefined)).toBe(true);
  });

  it('returns true when filterValues is an empty array', () => {
    expect(matchesFilter('t-shirt', [])).toBe(true);
  });

  it('returns true when value is included in filterValues', () => {
    expect(matchesFilter('t-shirt', ['t-shirt', 'hoodie'])).toBe(true);
  });

  it('returns false when value is not included in filterValues', () => {
    expect(matchesFilter('dress', ['t-shirt', 'hoodie'])).toBe(false);
  });

  it('returns false when value is undefined but filterValues is non-empty', () => {
    expect(matchesFilter(undefined, ['t-shirt'])).toBe(false);
  });
});

describe('generateId', () => {
  it('returns a non-empty string', () => {
    expect(typeof generateId()).toBe('string');
    expect(generateId().length).toBeGreaterThan(0);
  });

  it('generates unique ids on rapid successive calls', () => {
    const ids = new Set(Array.from({ length: 100 }, () => generateId()));
    expect(ids.size).toBe(100);
  });
});

describe('checkMaxFileSize', () => {
  it('returns true when file size is under the limit', () => {
    const file = { size: 100 } as File;
    expect(checkMaxFileSize(file, 200)).toBe(true);
  });

  it('returns true when file size equals the limit', () => {
    const file = { size: 200 } as File;
    expect(checkMaxFileSize(file, 200)).toBe(true);
  });

  it('returns false when file size exceeds the limit', () => {
    const file = { size: 500 } as File;
    expect(checkMaxFileSize(file, 200)).toBe(false);
  });
});

describe('formatPagination', () => {
  it('returns zeros when total is 0', () => {
    expect(formatPagination(1, 20, 0)).toEqual({ start: 0, end: 0, total: 0, totalPage: 0 });
  });

  it('computes correct range for the first page', () => {
    expect(formatPagination(1, 20, 50)).toEqual({ start: 1, end: 20, total: 50, totalPage: 3 });
  });

  it('computes correct range for the last partial page', () => {
    expect(formatPagination(3, 20, 50)).toEqual({ start: 41, end: 50, total: 50, totalPage: 3 });
  });
});

describe('getOrder', () => {
  it('maps descend to desc', () => {
    expect(getOrder('descend')).toBe('desc');
  });

  it('maps ascend to asc', () => {
    expect(getOrder('ascend')).toBe('asc');
  });

  it('returns undefined for null or undefined', () => {
    expect(getOrder(null)).toBeUndefined();
    expect(getOrder(undefined)).toBeUndefined();
  });
});
