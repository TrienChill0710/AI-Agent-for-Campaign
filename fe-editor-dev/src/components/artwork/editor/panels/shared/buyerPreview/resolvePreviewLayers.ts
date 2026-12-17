import { mapSelectableLayers } from '@makeit-pod/core/artwork/commands/layerTree';
import type {
  ArtworkLayoutItem,
  ArtworkPersistedLayer,
} from '@makeit-pod/core/artwork/model/layout';
import type { SelectableArtworkLayer } from '@makeit-pod/core/artwork/layers/types';
import { artworkLayerSet } from '@/lib/artwork/layerSet';

export function resolvePreviewLayers(
  layout: ArtworkLayoutItem,
  overridden: SelectableArtworkLayer,
): ArtworkPersistedLayer[] {
  return mapSelectableLayers(artworkLayerSet, layout.layers, overridden.id, () => overridden) ?? [];
}
