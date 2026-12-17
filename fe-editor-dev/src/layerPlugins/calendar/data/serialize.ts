import { cloneCalendarConfig } from './defaults';
import type { ArtworkCalendarLayer } from './schema';

export function calendarLayerToApiConfig(layer: ArtworkCalendarLayer): Record<string, unknown> {
  return {
    transform: { flipX: layer.transform.flipX, flipY: layer.transform.flipY },
    calendar: cloneCalendarConfig(layer.calendar),
  };
}
