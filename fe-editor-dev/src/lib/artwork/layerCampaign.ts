import type { SelectableArtworkLayer } from '@makeit-pod/core/artwork/layers/types';

export interface LayerCampaign {
  sourcesGroupOption?(layer: SelectableArtworkLayer): boolean;
  isLinked?(layer: SelectableArtworkLayer, other: SelectableArtworkLayer): boolean;
  optionItemThumbnail?(capability: string, value: string): string | undefined;
}
