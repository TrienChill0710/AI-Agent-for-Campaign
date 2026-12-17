import { layerBlendMode } from '@makeit-pod/core/artwork/bake/blend';
import type { ArtworkImageBlendingMode } from '@makeit-pod/core/artwork/model/layer.base';

export function getKonvaCompositeOperation(
  blendingMode?: ArtworkImageBlendingMode | null,
): GlobalCompositeOperation {
  return layerBlendMode(blendingMode);
}
