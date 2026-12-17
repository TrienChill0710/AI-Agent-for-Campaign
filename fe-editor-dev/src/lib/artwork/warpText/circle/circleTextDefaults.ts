import { createDefaultCircleWarpPayload } from '@makeit-pod/core/artwork/layers/text/warp/engine/circle/circleDefaults';
import type { ArtworkTextCircleWarpPayload } from '@makeit-pod/core/artwork/layers/text/warp/engine/types';

export function defaultCircleTextPayload(
  radius: number,
  radiusY?: number,
): ArtworkTextCircleWarpPayload {
  return {
    ...createDefaultCircleWarpPayload(radius, radiusY),
    verticalAlign: 'top',
    arcAlign: 'center',
  };
}
