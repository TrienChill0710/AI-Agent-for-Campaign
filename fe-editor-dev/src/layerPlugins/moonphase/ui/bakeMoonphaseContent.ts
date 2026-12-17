import type { BakeServices } from '@makeit-pod/core/artwork/bake/types';
import { type BakedContentResult, createBakedContentCache } from '@/lib/artwork/bakedContentCache';
import { bakeLayerContent } from '@/lib/artwork/bakedLayerSpec';
import { fontEngine } from '@/lib/artwork/textEngine/fonts/fontEngine';
import { bakeMoonphaseLayer } from '../data/bake';
import type { ArtworkMoonphaseLayer } from '../data/schema';

const services: BakeServices = { imageSize: () => null, fontEngine };

async function bakeMoonphaseContent(layer: ArtworkMoonphaseLayer): Promise<BakedContentResult> {
  const box = { width: layer.width, height: layer.height };
  const content = await bakeLayerContent(layer, bakeMoonphaseLayer, services, box);
  return { content, degraded: false };
}

export const moonphaseContentCache = createBakedContentCache();

export function moonphaseContentKey(layer: ArtworkMoonphaseLayer): string {
  const { date, style, customStyles } = layer.moonphase;
  const custom = customStyles.find((item) => item.id === style)?.images;
  return JSON.stringify([date, style, custom, Math.round(layer.width), Math.round(layer.height)]);
}

export function loadMoonphaseContent(layer: ArtworkMoonphaseLayer): Promise<BakedContentResult> {
  return moonphaseContentCache.load(moonphaseContentKey(layer), () => bakeMoonphaseContent(layer));
}
