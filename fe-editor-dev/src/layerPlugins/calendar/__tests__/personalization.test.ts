import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { describe, expect, it } from 'vitest';
import { createDefaultCalendarLayer } from '../data/defaults';
import { CalComponent } from '../data/engine/calendar.enum';
import { buyerDateOf, calendarPersonalization } from '../data/personalization';
import { isArtworkCalendarLayer } from '../data/schema';
import { CALENDAR_TEMPLATES } from '../data/templates';
import { buildCalendarTemplate } from '../ui/buildCalendarTemplate';
import { calendarPreviewLayout } from '../ui/panel/CalendarBuyerPreviewPanel';
import { useCalendarBuyerDateStore } from '../ui/panel/calendarBuyerDateStore';

const layer = (component = CalComponent.GRID) =>
  createDefaultCalendarLayer({ x: 0, y: 0, zCoordinate: 1, component });

describe('calendarPersonalization', () => {
  it('offers one date option per dated layer, none for a template rule', () => {
    expect(calendarPersonalization.options(layer())).toEqual([
      { facet: 'BASELINE', type: 'DATE_PICKER' },
    ]);
    expect(calendarPersonalization.options(layer(CalComponent.LINE))).toEqual([]);
    expect(calendarPersonalization.enabled(layer(CalComponent.LINE))).toBe(false);
    expect(calendarPersonalization.enabled(layer())).toBe(true);
  });

  it('reads the buyer date from a date or a text value, ISO or dd/mm/yyyy', () => {
    expect(buyerDateOf({ BASELINE: { date: '2027-03-05' } })).toBe('2027-03-05');
    expect(buyerDateOf({ BASELINE: { text: ' 5/3/2027 ' } })).toBe('2027-03-05');
    expect(buyerDateOf({ BASELINE: { date: '2027-02-30' } })).toBeNull();
    expect(buyerDateOf({})).toBeNull();
  });

  it('applies the buyer date and keeps the seller date without one', () => {
    const seller = layer();
    expect(
      calendarPersonalization.apply(seller, { BASELINE: { date: '2030-01-02' } }),
    ).toMatchObject({ calendar: { date: '2030-01-02' } });
    expect(calendarPersonalization.apply(seller, { BASELINE: { text: 'soon' } })).toBe(seller);
  });
});

describe('calendarPreviewLayout', () => {
  it('cuts the board to the calendar and dates all its parts', () => {
    const group = buildCalendarTemplate(CALENDAR_TEMPLATES[0], {
      x: 100,
      y: 50,
      width: 184,
      height: 184,
    });
    const other = { ...layer(CalComponent.DAY), xCoordinate: 400, yCoordinate: 400 };
    const layout = {
      id: 'b',
      width: 500,
      height: 500,
      layers: [group, other],
    } as unknown as ArtworkLayoutItem;
    const part = group.layers.filter(isArtworkCalendarLayer)[0];
    const preview = calendarPreviewLayout(layout, part, '2031-07-04');
    expect(preview.layers).toHaveLength(1);
    expect(preview.layout.width).toBeLessThan(250);
    const [shown] = preview.layers as unknown as (typeof group)[];
    expect(
      shown.layers.filter(isArtworkCalendarLayer).every((l) => l.calendar.date === '2031-07-04'),
    ).toBe(true);
  });
});

describe('useCalendarBuyerDateStore', () => {
  it('keeps the buyer date per calendar link, shared copies included', () => {
    const { setDate } = useCalendarBuyerDateStore.getState();
    setDate('link-a', '2030-05-06');
    setDate('link-b', '2031-01-01');
    expect(useCalendarBuyerDateStore.getState().dates).toEqual({
      'link-a': '2030-05-06',
      'link-b': '2031-01-01',
    });
    setDate('link-a', null);
    expect(useCalendarBuyerDateStore.getState().dates).toEqual({ 'link-b': '2031-01-01' });
  });
});
