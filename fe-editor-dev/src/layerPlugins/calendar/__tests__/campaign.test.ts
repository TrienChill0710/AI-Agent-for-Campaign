import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { createOptionSettings } from '@makeit-pod/core/personalization/options/options';
import type { CampaignOption } from '@makeit-pod/core/personalization/options/types';
import { describe, expect, it } from 'vitest';
import { listDesignElementSources } from '@/lib/personalization/designElements';
import { applyPreviewLayerStates } from '@/lib/personalization/previewLayout';
import { previewLayerStateOf } from '@/lib/personalization/previewValues';
import { isOptionGroup, optionHighlightIds } from '@/lib/personalization/optionLayers';
import { createDefaultCalendarLayer, defaultCalendarConfig } from '../data/defaults';
import { CalComponent } from '../data/engine/calendar.enum';
import { parseCalendarConfig } from '../data/normalize';
import { isArtworkCalendarLayer } from '../data/schema';
import { CALENDAR_TEMPLATES } from '../data/templates';
import { buildCalendarTemplate } from '../ui/buildCalendarTemplate';

const part = (id: string, component: CalComponent, linkId: string, z: number) => {
  const layer = createDefaultCalendarLayer({ id, x: 0, y: z * 10, zCoordinate: z, component });
  return { ...layer, calendar: { ...layer.calendar, linkId } };
};

const month = part('cal-month', CalComponent.MONTH, 'link-a', 1);
const line = part('cal-line', CalComponent.LINE, 'link-a', 2);
const grid = part('cal-grid', CalComponent.GRID, 'link-a', 3);
const other = part('cal-other', CalComponent.DAY, 'link-b', 4);
const board = {
  id: 'board',
  width: 500,
  height: 500,
  layers: [month, line, grid, other],
} as unknown as ArtworkLayoutItem;

const dateOption: CampaignOption = {
  id: 'date',
  type: 'text_input',
  unmappedApiType: 'DATE_PICKER',
  label: 'Pick your date',
  origin: 'personalize',
  capability: 'CALENDAR_DATE',
  sourceElementId: month.id,
  sourceBinding: {
    kind: 'ARTWORK_LAYER',
    artworkId: 1,
    facet: 'BASELINE',
    capability: 'CALENDAR_DATE',
    target: { kind: 'LAYER', layerId: 1 },
  },
  settings: {
    ...createOptionSettings('text_input'),
    externalSettings: { defaultValue: '2026-09-08' },
  },
} as CampaignOption;

const dateOf = (layout: ArtworkLayoutItem, id: string) =>
  (layout.layers ?? []).filter(isArtworkCalendarLayer).find((layer) => layer.id === id)?.calendar
    .date;

describe('the template rule', () => {
  it('never takes the buyer date option, also when stored on', () => {
    expect(defaultCalendarConfig(CalComponent.LINE, 'x').personalize.enabled).toBe(false);
    expect(defaultCalendarConfig(CalComponent.GRID, 'x').personalize.enabled).toBe(true);
    expect(
      parseCalendarConfig({ component: CalComponent.LINE, personalize: { enabled: true } }, 'x')
        .personalize.enabled,
    ).toBe(false);
  });
});

describe('the campaign preview of a calendar date option', () => {
  const sources = listDesignElementSources([board], () => null);

  it('shows the buyer date on every part of the calendar, not on other calendars', () => {
    const states = previewLayerStateOf(board.id, sources, [dateOption], {
      date: { text: '2031-07-04' },
    });
    expect(states.get(month.id)).toEqual({ values: { BASELINE: { date: '2031-07-04' } } });

    const shown = applyPreviewLayerStates(board, states, new Map());
    expect(dateOf(shown, month.id)).toBe('2031-07-04');
    expect(dateOf(shown, grid.id)).toBe('2031-07-04');
    expect(dateOf(shown, other.id)).toBe(other.calendar.date);
  });

  it('keeps the seller date until the buyer picks a whole date', () => {
    const states = previewLayerStateOf(board.id, sources, [dateOption], { date: { text: '' } });
    expect(states.size).toBe(0);
  });

  it('highlights the whole calendar for its option', () => {
    expect(optionHighlightIds(board.layers ?? [], month.id).sort()).toEqual(
      [grid.id, line.id, month.id].sort(),
    );
    expect(optionHighlightIds(board.layers ?? [], 'text-1')).toEqual(['text-1']);
  });
});

describe('a calendar template group, as the backend points its option at the group', () => {
  const first = {
    ...buildCalendarTemplate(CALENDAR_TEMPLATES[0], { x: 0, y: 0, width: 184, height: 184 }),
    id: 'g1',
  };
  const copy = {
    ...first,
    id: 'g2',
    layers: first.layers.map((layer) => ({ ...layer, id: `${layer.id}-copy` })),
  };
  const groupBoard = {
    id: 'gb',
    width: 500,
    height: 500,
    layers: [first, copy],
  } as unknown as ArtworkLayoutItem;
  const onGroup = { ...dateOption, sourceElementId: 'g1' } as CampaignOption;
  const calendarsOf = (layout: ArtworkLayoutItem, groupId: string) =>
    ((layout.layers ?? []) as (typeof first)[])
      .find((layer) => layer.id === groupId)
      ?.layers.filter(isArtworkCalendarLayer) ?? [];

  it('lists the group as the option source, under the id the backend gives it', () => {
    const sources = listDesignElementSources([groupBoard], () => null);
    expect(sources.map((source) => source.id)).toEqual(expect.arrayContaining(['g1', 'g2']));
    const byApiId = listDesignElementSources(
      [groupBoard],
      () => null,
      (id) => (id === 'g1' ? '100' : undefined),
    );
    expect(byApiId.find((source) => source.id === '100')?.layerId).toBe('g1');
  });

  it('dates every part inside that group only, not its duplicate', () => {
    const sources = listDesignElementSources([groupBoard], () => null);
    const states = previewLayerStateOf(groupBoard.id, sources, [onGroup], {
      date: { text: '2031-07-04' },
    });
    const shown = applyPreviewLayerStates(groupBoard, states, new Map());
    expect(calendarsOf(shown, 'g1').every((layer) => layer.calendar.date === '2031-07-04')).toBe(
      true,
    );
    expect(calendarsOf(shown, 'g2').some((layer) => layer.calendar.date === '2031-07-04')).toBe(
      false,
    );
  });

  it('highlights the whole group', () => {
    expect(optionHighlightIds(groupBoard.layers ?? [], 'g1').sort()).toEqual(
      first.layers.map((layer) => layer.id).sort(),
    );
  });

  it('is no calendar source when no part takes a buyer date', () => {
    const off = {
      ...first,
      id: 'g3',
      layers: first.layers.map((layer) =>
        isArtworkCalendarLayer(layer)
          ? { ...layer, calendar: { ...layer.calendar, personalize: { enabled: false } } }
          : layer,
      ),
    };
    expect(isOptionGroup(off as never)).toBe(false);
    expect(isOptionGroup(first as never)).toBe(true);
  });
});
