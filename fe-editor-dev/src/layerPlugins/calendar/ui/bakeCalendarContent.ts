import type { BakeServices } from '@makeit-pod/core/artwork/bake/types';
import { type BakedContentResult, createBakedContentCache } from '@/lib/artwork/bakedContentCache';
import { bakeLayerContent } from '@/lib/artwork/bakedLayerSpec';
import { fontEngine } from '@/lib/artwork/textEngine/fonts/fontEngine';
import { bakeCalendarLayer } from '../data/bake';
import type { ArtworkCalendarLayer } from '../data/schema';

async function bakeCalendarContent(layer: ArtworkCalendarLayer): Promise<BakedContentResult> {
  let degraded = false;
  const services: BakeServices = {
    imageSize: () => null,
    fontEngine: {
      ...fontEngine,
      layoutText: (input) =>
        fontEngine.layoutText(input).catch((error: unknown) => {
          degraded = true;
          throw error;
        }),
    },
  };
  const box = { width: layer.width, height: layer.height };
  const content = await bakeLayerContent(layer, bakeCalendarLayer, services, box);
  return { content, degraded };
}

export const calendarContentCache = createBakedContentCache();

export function calendarContentKey(layer: ArtworkCalendarLayer): string {
  const { personalize: _personalize, ...drawn } = layer.calendar;
  return JSON.stringify([drawn, Math.round(layer.width), Math.round(layer.height)]);
}

export function loadCalendarContent(layer: ArtworkCalendarLayer): Promise<BakedContentResult> {
  return calendarContentCache.load(calendarContentKey(layer), () => bakeCalendarContent(layer));
}
