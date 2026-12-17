import { describe, expect, it } from 'vitest';
import { getTimeZoneOffsetMinutes, lookupTimeZone, resolveTimeZone } from '@/lib/server/timezone';

describe('timezone lookup', () => {
  it('resolves a timezone from coordinates', () => {
    expect(resolveTimeZone(10.8231, 106.6297)).toBe('Asia/Ho_Chi_Minh');
  });

  it('calculates a timezone offset without daylight saving time', () => {
    const date = new Date('2026-07-15T12:00:00.000Z');

    expect(getTimeZoneOffsetMinutes('Asia/Ho_Chi_Minh', date)).toBe(420);
  });

  it('calculates daylight saving offsets for the requested date', () => {
    const winter = new Date('2026-01-15T12:00:00.000Z');
    const summer = new Date('2026-07-15T12:00:00.000Z');

    expect(getTimeZoneOffsetMinutes('America/New_York', winter)).toBe(-300);
    expect(getTimeZoneOffsetMinutes('America/New_York', summer)).toBe(-240);
  });

  it('returns the timezone and offset together', () => {
    const result = lookupTimeZone(40.7128, -74.006, new Date('2026-07-15T12:00:00.000Z'));

    expect(result).toEqual({
      timeZone: 'America/New_York',
      offsetMinutes: -240,
    });
  });
});
