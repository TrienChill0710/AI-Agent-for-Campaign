import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { formatCalendarDate } from '@/utils/assetDate.util';

describe('formatCalendarDate', () => {
  const originalTz = process.env.TZ;

  beforeEach(() => {
    // West of UTC, where reading `YYYY-MM-DD` as UTC midnight lands on the day before.
    process.env.TZ = 'America/New_York';
  });

  afterEach(() => {
    process.env.TZ = originalTz;
  });

  it('shows a calendar date as that same day in any timezone', () => {
    expect(formatCalendarDate('2026-12-05')).toBe(new Date(2026, 11, 5).toLocaleDateString());
  });

  it('shows a dash for no date or one that is not YYYY-MM-DD', () => {
    expect(formatCalendarDate(null)).toBe('-');
    expect(formatCalendarDate('soon')).toBe('-');
  });
});
