import { cloneMoonphaseConfig } from './defaults';
import type { ArtworkMoonphaseLayer } from './schema';

export function moonphaseLayerToApiConfig(layer: ArtworkMoonphaseLayer): Record<string, unknown> {
  return {
    transform: { flipX: layer.transform.flipX, flipY: layer.transform.flipY },
    moonphase: cloneMoonphaseConfig(layer.moonphase),
  };
}
