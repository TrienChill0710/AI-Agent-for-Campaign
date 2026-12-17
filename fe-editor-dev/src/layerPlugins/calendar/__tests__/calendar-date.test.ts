import { describe, expect, it } from 'vitest';
import {
  daysInMonth,
  formatCalendarText,
  isLeapYear,
  monthWeeks,
  ordinal,
  parseDmyDate,
  parseIsoDate,
  roman,
  toDmyDate,
  toIsoDate,
  weekColumns,
  weekdayOf,
} from '../data/engine/calendar-date';
import {
  CalComponent,
  CalDayStyle,
  CalMonthStyle,
  CalWeekStart,
  CalWeekday,
  CalWeekdayStyle,
  CalYearStyle,
} from '../data/engine/calendar.enum';

const SPEC_DATE = { year: 2026, month: 9, day: 8 };

describe('calendar dates', () => {
  it('knows leap years and month lengths', () => {
    expect([1900, 2000, 2024, 2026].map(isLeapYear)).toEqual([false, true, true, false]);
    expect(daysInMonth(2024, 2)).toBe(29);
    expect(daysInMonth(2026, 2)).toBe(28);
    expect(daysInMonth(2026, 4)).toBe(30);
    expect(daysInMonth(2026, 12)).toBe(31);
  });

  it('computes the weekday without Date', () => {
    expect(weekdayOf(SPEC_DATE)).toBe(CalWeekday.TUESDAY);
    expect(weekdayOf({ year: 2000, month: 1, day: 1 })).toBe(CalWeekday.SATURDAY);
    expect(weekdayOf({ year: 2024, month: 2, day: 29 })).toBe(CalWeekday.THURSDAY);
    for (let day = 1; day <= 365; day += 17) {
      const date = new Date(Date.UTC(2025, 0, day));
      const value = { year: 2025, month: date.getUTCMonth() + 1, day: date.getUTCDate() };
      expect(weekdayOf(value)).toBe(date.getUTCDay());
    }
  });

  it('reads only real days, stored or typed', () => {
    expect(parseIsoDate('2026-09-08')).toEqual(SPEC_DATE);
    expect(parseIsoDate('2026-02-29')).toBeNull();
    expect(parseIsoDate('2026-9-8')).toBeNull();
    expect(parseIsoDate(20260908)).toBeNull();
    expect(parseDmyDate('08/09/2026')).toEqual(SPEC_DATE);
    expect(parseDmyDate('31/04/2026')).toBeNull();
    expect(toIsoDate(SPEC_DATE)).toBe('2026-09-08');
    expect(toDmyDate(SPEC_DATE)).toBe('08/09/2026');
  });

  it('writes ordinals and roman numerals', () => {
    expect([1, 2, 3, 4, 11, 12, 13, 21, 22, 23, 31].map(ordinal)).toEqual([
      '1st',
      '2nd',
      '3rd',
      '4th',
      '11th',
      '12th',
      '13th',
      '21st',
      '22nd',
      '23rd',
      '31st',
    ]);
    expect([1, 4, 9, 12, 2026].map(roman)).toEqual(['I', 'IV', 'IX', 'XII', 'MMXXVI']);
  });

  it.each([
    [CalComponent.WEEKDAY, CalWeekdayStyle.FULL, 'Tuesday'],
    [CalComponent.WEEKDAY, CalWeekdayStyle.SHORT, 'Tue'],
    [CalComponent.WEEKDAY, CalWeekdayStyle.INITIAL, 'T'],
    [CalComponent.DAY, CalDayStyle.NUMBER, '8'],
    [CalComponent.DAY, CalDayStyle.PADDED, '08'],
    [CalComponent.DAY, CalDayStyle.ORDINAL, '8th'],
    [CalComponent.MONTH, CalMonthStyle.FULL, 'September'],
    [CalComponent.MONTH, CalMonthStyle.SHORT, 'Sep'],
    [CalComponent.MONTH, CalMonthStyle.NUMBER, '9'],
    [CalComponent.MONTH, CalMonthStyle.PADDED, '09'],
    [CalComponent.MONTH, CalMonthStyle.ROMAN, 'IX'],
    [CalComponent.YEAR, CalYearStyle.FULL, '2026'],
    [CalComponent.YEAR, CalYearStyle.SHORT, '26'],
  ])('%s %s shows %s for 08/09/2026 (spec 5.1)', (component, style, text) => {
    expect(formatCalendarText(component, style, SPEC_DATE)).toBe(text);
  });

  it('lays the month out from the week start day', () => {
    expect(weekColumns(CalWeekStart.MONDAY)[0]).toBe(CalWeekday.MONDAY);
    expect(weekColumns(CalWeekStart.SUNDAY)[0]).toBe(CalWeekday.SUNDAY);
    // 1 September 2026 is a Tuesday.
    const monday = monthWeeks(SPEC_DATE, CalWeekStart.MONDAY);
    expect(monday[0]).toEqual([null, 1, 2, 3, 4, 5, 6]);
    expect(monday).toHaveLength(5);
    const sunday = monthWeeks(SPEC_DATE, CalWeekStart.SUNDAY);
    expect(sunday[0]).toEqual([null, null, 1, 2, 3, 4, 5]);
    expect(sunday.flat().filter(Boolean)).toHaveLength(30);
    // February 2026 starts on a Sunday: four full rows from Sunday, five from Monday.
    expect(monthWeeks({ year: 2026, month: 2 }, CalWeekStart.SUNDAY)).toHaveLength(4);
    expect(monthWeeks({ year: 2026, month: 2 }, CalWeekStart.MONDAY)).toHaveLength(5);
  });
});
