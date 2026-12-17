import type { BakeServices } from '@makeit-pod/core/artwork/bake/types';
import { bakeStarMapLayer } from '@makeit-pod/core/artwork/layers/starmap/bake';
import type { ArtworkStarMapLayer } from '@makeit-pod/core/artwork/layers/starmap/schema';
import { type BakedContentResult, createBakedContentCache } from '@/lib/artwork/bakedContentCache';
import { type BakedLayerContent, bakeLayerContent } from '@/lib/artwork/bakedLayerSpec';
import { artworkLayerServices } from '@/lib/artwork/layerSet';
import { fontEngine } from '@/lib/artwork/textEngine/fonts/fontEngine';

/** What the editor bakes star maps with: the same services the render server gives. */
export const editorStarMapServices: BakeServices = {
  fontEngine,
  imageSize: () => null,
  layerServices: artworkLayerServices,
};

/** Side of the square star maps are baked in; any size draws the same once stretched. */
export const STAR_MAP_BAKE_SIZE = 1000;

/**
 * The star map's content as the render server draws it, in a `STAR_MAP_BAKE_SIZE` square:
 * sky background, sky and the ellipse clip. Every part of the bake scales with the box, so
 * stretching this square over a `width × height` box draws what baking at that box draws.
 * Null when baking omits the layer (no catalog, invalid date).
 */
export function bakeStarMapContent(layer: ArtworkStarMapLayer): Promise<BakedLayerContent | null> {
  return bakeLayerContent(layer, bakeStarMapLayer, editorStarMapServices, {
    width: STAR_MAP_BAKE_SIZE,
    height: STAR_MAP_BAKE_SIZE,
  });
}

export const starMapContentCache = createBakedContentCache();

/** Personalize is not drawn, so editing themes reuses the content. */
export function starMapContentKey(starMap: ArtworkStarMapLayer['starMap']): string {
  const { personalize: _personalize, ...drawn } = starMap;
  return JSON.stringify(drawn);
}

export function loadStarMapContent(layer: ArtworkStarMapLayer): Promise<BakedContentResult> {
  return starMapContentCache.load(starMapContentKey(layer.starMap), async () => ({
    content: await bakeStarMapContent(layer),
  }));
}
