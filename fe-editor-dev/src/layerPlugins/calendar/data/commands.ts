import {
  type ArtworkCalendarLayer,
  type CalendarConfig,
  type CalendarGridConfig,
  isArtworkCalendarLayer,
} from './schema';

export type CalendarConfigPatch = Partial<Pick<CalendarConfig, 'date' | 'style'>> & {
  text?: Partial<CalendarConfig['text']>;
  personalize?: Partial<CalendarConfig['personalize']>;
};

export function patchCalendarConfig(
  layer: ArtworkCalendarLayer,
  patch: CalendarConfigPatch,
): ArtworkCalendarLayer {
  const { format: _format, ...unformatted } = layer.calendar;
  const base = patch.style === undefined ? layer.calendar : unformatted;
  return {
    ...layer,
    calendar: {
      ...base,
      ...patch,
      text: { ...base.text, ...patch.text },
      personalize: { ...base.personalize, ...patch.personalize },
    },
  };
}

export function patchCalendarGrid(
  layer: ArtworkCalendarLayer,
  patch: Partial<CalendarGridConfig>,
): ArtworkCalendarLayer {
  const { grid } = layer.calendar;
  if (!grid) return layer;
  return { ...layer, calendar: { ...layer.calendar, grid: { ...grid, ...patch } } };
}

export type CalendarLinkedPatch = Pick<CalendarConfigPatch, 'date' | 'personalize'>;

type LayerTree = { id?: unknown; layers?: unknown };

function containerOf(tree: readonly unknown[], id: string): readonly unknown[] | null {
  for (const node of tree) {
    const { id: nodeId, layers } = (node ?? {}) as LayerTree;
    if (nodeId === id) return tree;
    if (Array.isArray(layers)) {
      const found = containerOf(layers, id);
      if (found) return found;
    }
  }
  return null;
}

export function calendarLayersOfLink(
  tree: readonly unknown[],
  id: string,
  linkId: string,
): ArtworkCalendarLayer[] {
  return (containerOf(tree, id) ?? []).filter(
    (layer): layer is ArtworkCalendarLayer =>
      isArtworkCalendarLayer(layer) && layer.calendar.linkId === linkId,
  );
}

export function calendarLinkOf(leaves: readonly unknown[], isOneGroup: boolean): string | null {
  const calendars = leaves.filter(isArtworkCalendarLayer);
  const [first] = calendars;
  if (!first || calendars.length < 2) return null;
  if (!isOneGroup && calendars.length !== leaves.length) return null;
  const { linkId } = first.calendar;
  return calendars.every((layer) => layer.calendar.linkId === linkId) ? linkId : null;
}
