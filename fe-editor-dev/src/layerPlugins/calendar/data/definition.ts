import {
  type ArtworkLayerPluginDefinition,
  PLUGIN_API_VERSION,
} from '@makeit-pod/core/artwork/plugin/api';
import { CALENDAR_ID_PREFIX } from './defaults';
import { normalizeArtworkCalendarLayer } from './normalize';
import { calendarPersonalization } from './personalization';
import {
  type ArtworkCalendarLayer,
  CALENDAR_API_TYPE,
  CALENDAR_TYPE,
  isArtworkCalendarLayer,
} from './schema';
import { calendarLayerToApiConfig } from './serialize';
import { calendarWireSpec } from './wire';

export const calendarLayerDefinition = {
  kind: 'calendar',
  type: CALENDAR_TYPE,
  idPrefix: CALENDAR_ID_PREFIX,
  isLayer: isArtworkCalendarLayer,
  extraComparatorFields: ['calendar', 'transform.flipX', 'transform.flipY'],
  apiType: CALENDAR_API_TYPE,
  wire: calendarWireSpec,
  apiVersion: PLUGIN_API_VERSION,
  fromApi: normalizeArtworkCalendarLayer,
  toApi: calendarLayerToApiConfig,
  personalization: calendarPersonalization,
  shareable: { fields: ['calendar', 'opacity'] },
  load: async () => ({ bake: (await import('./bake')).bakeCalendarLayer }),
} as const satisfies ArtworkLayerPluginDefinition<ArtworkCalendarLayer, 'calendar'>;
