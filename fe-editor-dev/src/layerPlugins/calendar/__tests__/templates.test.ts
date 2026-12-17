import { isArtworkObjectLayer } from '@makeit-pod/core/artwork/layers/object/schema';
import { describe, expect, it } from 'vitest';
import { calendarLayersOfLink, calendarLinkOf, patchCalendarConfig } from '../data/commands';
import { createDefaultCalendarLayer } from '../data/defaults';
import { CalComponent, CalFontSizeMode } from '../data/engine/calendar.enum';
import { isArtworkCalendarLayer } from '../data/schema';
import { CALENDAR_TEMPLATES, DEFAULT_CALENDAR_TEMPLATE } from '../data/templates';
import { buildCalendarTemplate } from '../ui/buildCalendarTemplate';
import { calendarLayerUI } from '../ui';

const BOX = { x: 10, y: 20, width: 400, height: 184 };

describe('calendar templates', () => {
  it('have unique ids, a date and one date grid each', () => {
    const ids = CALENDAR_TEMPLATES.map((template) => template.id);
    expect(new Set(ids).size).toBe(14);
    for (const template of [DEFAULT_CALENDAR_TEMPLATE, ...CALENDAR_TEMPLATES]) {
      expect(template.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(template.parts.filter((part) => part.part === 'grid')).toHaveLength(1);
    }
  });

  it('build a group in the largest centred square, its calendars on one link and date', () => {
    const template = CALENDAR_TEMPLATES[0];
    const group = buildCalendarTemplate(template, BOX);
    expect(group).toMatchObject({
      type: 'OBJECT',
      objectRole: 'group',
      xCoordinate: 118,
      yCoordinate: 20,
      width: 184,
      height: 184,
    });
    expect(group.layers).toHaveLength(template.parts.length);
    const calendars = group.layers.filter(isArtworkCalendarLayer);
    const [first] = calendars;
    expect(new Set(calendars.map((layer) => layer.calendar.linkId)).size).toBe(1);
    expect(calendars.every((layer) => layer.calendar.date === template.date)).toBe(true);
    expect(first.calendar.linkId).not.toBe(first.id);
    // Frame units are doubled: 92 → 184.
    expect(first).toMatchObject({ xCoordinate: 8, yCoordinate: 4, width: 168, height: 14 });
    expect(first.calendar.text.fontSize).toBe(CalFontSizeMode.AUTO);
    const grid = calendars.find((layer) => layer.calendar.component === CalComponent.GRID);
    expect(grid?.calendar.text.fontSize).toBe(8);
    expect(group.layers.find((layer) => layer.type === 'TEXT')).toMatchObject({
      content: { text: 'New month, new beginning!' },
      font: { family: 'Caveat', size: 14 },
    });
  });

  it('give each insert its own link', () => {
    const a = buildCalendarTemplate(DEFAULT_CALENDAR_TEMPLATE, BOX).layers.filter(
      isArtworkCalendarLayer,
    );
    const b = buildCalendarTemplate(DEFAULT_CALENDAR_TEMPLATE, BOX).layers.filter(
      isArtworkCalendarLayer,
    );
    expect(a[0].calendar.linkId).not.toBe(b[0].calendar.linkId);
  });

  it('insert as a group for a template id and alone for a component', () => {
    const { insert } = calendarLayerUI;
    expect(insert.createGroup(BOX, 'week-strip')?.name).toBe('Week strip');
    expect(insert.createGroup(BOX, undefined)?.name).toBe(DEFAULT_CALENDAR_TEMPLATE.name);
    expect(insert.createGroup(BOX, CalComponent.DAY)).toBeNull();
  });
});

describe('calendarLayersOfLink', () => {
  it('finds the linked layers beside a layer only, so a duplicated group keeps its date', () => {
    const group = buildCalendarTemplate(CALENDAR_TEMPLATES[1], BOX);
    const copy = {
      ...group,
      id: 'copy',
      layers: group.layers.map((l) => ({ ...l, id: `${l.id}-copy` })),
    };
    const [first] = group.layers.filter(isArtworkCalendarLayer);
    const linked = calendarLayersOfLink([group, copy], first.id, first.calendar.linkId);
    expect(linked).toHaveLength(group.layers.filter(isArtworkCalendarLayer).length);
    expect(linked.every((layer) => !layer.id.endsWith('-copy'))).toBe(true);
    expect(isArtworkObjectLayer(copy)).toBe(true);
  });
});

describe('patchCalendarConfig', () => {
  it('drops the template format when a style is chosen', () => {
    const [month] = buildCalendarTemplate(CALENDAR_TEMPLATES[0], BOX).layers.filter(
      isArtworkCalendarLayer,
    );
    expect(month.calendar.format).toBeDefined();
    expect(patchCalendarConfig(month, { date: '2027-01-01' }).calendar.format).toBeDefined();
    expect(patchCalendarConfig(month, { style: month.calendar.style }).calendar).not.toHaveProperty(
      'format',
    );
  });
});

describe('calendarLinkOf', () => {
  const group = buildCalendarTemplate(CALENDAR_TEMPLATES[0], BOX);
  const calendars = group.layers.filter(isArtworkCalendarLayer);
  const label = group.layers.find((layer) => layer.type === 'TEXT');
  const lone = createDefaultCalendarLayer({ x: 0, y: 0, zCoordinate: 1 });

  it('edits a template group as one calendar, its labels included', () => {
    expect(calendarLinkOf(group.layers, true)).toBe(calendars[0].calendar.linkId);
  });

  it('edits two or more ungrouped parts as one calendar, nothing else mixed in', () => {
    expect(calendarLinkOf(calendars, false)).toBe(calendars[0].calendar.linkId);
    expect(calendarLinkOf([...calendars, label], false)).toBeNull();
  });

  it('leaves a lone calendar beside another layer to the multi panel', () => {
    expect(calendarLinkOf([lone, label], false)).toBeNull();
    expect(calendarLinkOf([lone, calendars[0]], false)).toBeNull();
  });
});
