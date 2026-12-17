import type {
  LayerOptionType,
  LayerPersonalization,
  PersonalizationValues,
} from '@makeit-pod/core/artwork/plugin/api';
import { CalComponent } from './engine/calendar.enum';
import { parseDmyDate, parseIsoDate, toIsoDate } from './engine/calendar-date';
import type { ArtworkCalendarLayer } from './schema';

// TODO(core): LayerOptionType has no DATE_PICKER yet.
const CALENDAR_DATE_OPTION_TYPE = 'DATE_PICKER' as LayerOptionType;

export function buyerDateOf(values: PersonalizationValues): string | null {
  const value = values.BASELINE;
  const raw = value?.date ?? value?.text;
  if (typeof raw !== 'string') return null;
  const date = parseIsoDate(raw.trim()) ?? parseDmyDate(raw.trim());
  return date ? toIsoDate(date) : null;
}

export const calendarPersonalization: LayerPersonalization<ArtworkCalendarLayer> = {
  enabled: (layer) =>
    layer.calendar.component !== CalComponent.LINE && layer.calendar.personalize.enabled,
  options: (layer) =>
    layer.calendar.component === CalComponent.LINE
      ? []
      : [{ facet: 'BASELINE', type: CALENDAR_DATE_OPTION_TYPE }],
  apply(layer, values) {
    const date = buyerDateOf(values);
    if (!date || date === layer.calendar.date) return layer;
    return { ...layer, calendar: { ...layer.calendar, date } };
  },
};
