import { describe, expect, it } from 'vitest';
import { DEFAULT_CALENDAR_DATE, defaultCalendarConfig } from '../data/defaults';
import {
  CalCheckmarkShape,
  CalComponent,
  CalFontSizeMode,
  CalMonthStyle,
  CalWeekStart,
  CalWeekday,
  CalWeekdayStyle,
} from '../data/engine/calendar.enum';
import { parseCalendarConfig } from '../data/normalize';

const ID = 'calendar-1';

describe('parseCalendarConfig', () => {
  it('gives the defaults for a missing block: weekday, 08/09/2026, Inter auto black', () => {
    expect(parseCalendarConfig(undefined, ID)).toEqual(
      defaultCalendarConfig(CalComponent.WEEKDAY, ID),
    );
    expect(defaultCalendarConfig(CalComponent.WEEKDAY, ID)).toMatchObject({
      date: '2026-09-08',
      style: CalWeekdayStyle.FULL,
      text: {
        fontFamily: 'Inter',
        fontSize: CalFontSizeMode.AUTO,
        align: 'center',
        color: '#000000',
      },
      grid: null,
    });
  });

  it('gives a new grid Monday first, a black 30% circle and no weekend highlight', () => {
    expect(defaultCalendarConfig(CalComponent.GRID, ID).grid).toEqual({
      weekStart: CalWeekStart.MONDAY,
      weekText: null,
      checkmark: { shape: CalCheckmarkShape.CIRCLE, color: '#000000', size: 30 },
      weekend: null,
    });
  });

  it('drops invalid values field by field', () => {
    const config = parseCalendarConfig(
      {
        component: CalComponent.MONTH,
        date: '2026-02-30',
        style: CalWeekdayStyle.INITIAL,
        text: { fontFamily: '', fontSize: -4, align: 'justify', color: 'red' },
        grid: { weekStart: CalWeekStart.SUNDAY },
      },
      ID,
    );
    expect(config).toEqual({
      ...defaultCalendarConfig(CalComponent.MONTH, ID),
      date: DEFAULT_CALENDAR_DATE,
      style: CalMonthStyle.FULL,
    });
  });

  it('keeps a stored grid, removed checkmark and weekend days', () => {
    const config = parseCalendarConfig(
      {
        component: CalComponent.GRID,
        date: '2024-02-29',
        grid: {
          weekStart: CalWeekStart.SUNDAY,
          weekText: { fontFamily: 'Allan', fontSize: 12, align: 'start', color: '#112233' },
          checkmark: null,
          weekend: {
            days: [CalWeekday.SUNDAY, 9, CalWeekday.SUNDAY, CalWeekday.MONDAY],
            color: '#00ff00',
          },
        },
      },
      ID,
    );
    expect(config.date).toBe('2024-02-29');
    expect(config.grid).toEqual({
      weekStart: CalWeekStart.SUNDAY,
      weekText: { fontFamily: 'Allan', fontSize: 12, align: 'start', color: '#112233' },
      checkmark: null,
      weekend: { days: [CalWeekday.SUNDAY, CalWeekday.MONDAY], color: '#00ff00' },
    });
  });

  it('keeps the Date personalize switch, on unless stored off', () => {
    expect(defaultCalendarConfig(CalComponent.DAY, ID).personalize).toEqual({ enabled: true });
    expect(parseCalendarConfig({ personalize: {} }, ID).personalize).toEqual({ enabled: true });
    expect(parseCalendarConfig({ personalize: { enabled: false } }, ID).personalize).toEqual({
      enabled: false,
    });
  });

  it('never gives a single component grid settings', () => {
    expect(
      parseCalendarConfig({ component: CalComponent.DAY, grid: { weekStart: 'sunday' } }, ID).grid,
    ).toBeNull();
  });

  it('keeps a stored link and falls back to the layer id', () => {
    expect(parseCalendarConfig({ linkId: 'calendar-link' }, ID).linkId).toBe('calendar-link');
    expect(parseCalendarConfig({ linkId: 4 }, ID).linkId).toBe(ID);
  });

  it('keeps template fields and drops broken ones', () => {
    const config = parseCalendarConfig(
      {
        component: CalComponent.MONTH,
        format: '{month:full}.',
        text: { fontFamily: 'Anton', letterSpacing: 12, textCase: 'upper', color: '#27272a' },
      },
      ID,
    );
    expect(config.format).toBe('{month:full}.');
    expect(config.text).toMatchObject({ letterSpacing: 12, textCase: 'upper' });
    expect(
      parseCalendarConfig({ format: 'x'.repeat(500), text: { textCase: 'title' } }, ID),
    ).not.toHaveProperty('format');
  });

  it('keeps a stored checkmark upload and drops a broken one', () => {
    const upload = {
      artworkAssetId: 3,
      name: 'Logo',
      src: 'https://cdn.example.com/logo.png',
      naturalWidth: 64,
      naturalHeight: 32,
    };
    const grid = (checkmark: unknown) =>
      parseCalendarConfig({ component: CalComponent.GRID, grid: { checkmark } }, ID).grid;
    expect(grid({ shape: 'circle', upload })?.checkmark?.upload).toEqual(upload);
    expect(
      grid({ shape: 'circle', upload: { ...upload, artworkAssetId: 0 } })?.checkmark,
    ).not.toHaveProperty('upload');
    expect(
      grid({ shape: 'circle', upload: { ...upload, naturalWidth: -1 } })?.checkmark,
    ).not.toHaveProperty('upload');
  });

  it('keeps the italic a template sets', () => {
    expect(parseCalendarConfig({ text: { italic: true } }, ID).text.italic).toBe(true);
    expect(parseCalendarConfig({ text: { italic: 'yes' } }, ID).text).not.toHaveProperty('italic');
  });
});
