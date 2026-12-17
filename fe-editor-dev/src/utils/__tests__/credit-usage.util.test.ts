import { describe, expect, it } from 'vitest';
import { creditUsage } from '@/utils/credit-usage.util';

describe('creditUsage — Credit balance card (P05 §5)', () => {
  it('nothing spent: 0%, no warning', () => {
    expect(creditUsage(0, 2000)).toEqual({
      percent: 0,
      label: '0%',
      low: false,
      remainingPercent: 100,
    });
  });

  it('floors: 99.6% shows 99%, and float maths do not drift (57/100 → 57%)', () => {
    expect(creditUsage(996, 1000).label).toBe('99%');
    expect(creditUsage(57, 100).label).toBe('57%');
    expect(creditUsage(29, 100).label).toBe('29%');
  });

  it('100% only when fully spent', () => {
    expect(creditUsage(999.9, 1000).label).toBe('99%');
    expect(creditUsage(1000, 1000).label).toBe('100%');
  });

  it('spent but under 1% shows "<1%"', () => {
    expect(creditUsage(1, 2000)).toMatchObject({ label: '<1%', percent: 0 });
  });

  it('≤ 10% left (≥ 90% spent) warns, with the percent left', () => {
    expect(creditUsage(899, 1000).low).toBe(false);
    expect(creditUsage(900, 1000).low).toBe(true);
    expect(creditUsage(950, 1000)).toMatchObject({ low: true, remainingPercent: 5 });
  });

  it('a zero total does not divide by zero', () => {
    expect(creditUsage(0, 0)).toMatchObject({ percent: 0, label: '0%', low: false });
  });
});
