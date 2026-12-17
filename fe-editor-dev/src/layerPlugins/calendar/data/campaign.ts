import type { LayerCampaign } from '@/lib/artwork/layerCampaign';
import { CalComponent } from './engine/calendar.enum';
import { isArtworkCalendarLayer } from './schema';

export const calendarCampaign: LayerCampaign = {
  sourcesGroupOption: (layer) =>
    isArtworkCalendarLayer(layer) &&
    layer.calendar.personalize.enabled &&
    layer.calendar.component !== CalComponent.LINE,
  isLinked: (layer, other) =>
    isArtworkCalendarLayer(layer) &&
    isArtworkCalendarLayer(other) &&
    other.calendar.linkId === layer.calendar.linkId,
};
