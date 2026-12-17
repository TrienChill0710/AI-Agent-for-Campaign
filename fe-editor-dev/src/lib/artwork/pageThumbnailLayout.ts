import { isNodeHidden } from '@makeit-pod/core/artwork/engines/scene/visibility';
import { isArtworkObjectLayer } from '@makeit-pod/core/artwork/layers/object/schema';
import type {
  ArtworkLayoutItem,
  ArtworkPersistedLayer,
} from '@makeit-pod/core/artwork/model/layout';
import {
  isCanvasLayout,
  isUnknownKindLayer,
} from '@makeit-pod/core/artwork/model/layoutPredicates';

export function countLeafLayers(layers: readonly ArtworkPersistedLayer[] | undefined): number {
  let count = 0;
  for (const layer of layers ?? []) {
    if (isNodeHidden(layer) || isUnknownKindLayer(layer)) continue;
    count += isArtworkObjectLayer(layer) ? countLeafLayers(layer.layers) : 1;
  }
  return count;
}

function layoutWithMostLayers(items: readonly ArtworkLayoutItem[]): ArtworkLayoutItem | null {
  let best: ArtworkLayoutItem | null = null;
  let bestCount = -1;
  for (const item of items) {
    const count = countLeafLayers(item.layers);
    if (count >= bestCount) {
      best = item;
      bestCount = count;
    }
  }
  return best;
}

export function pageThumbnailLayout(items: readonly ArtworkLayoutItem[]): ArtworkLayoutItem | null {
  const boards = items.filter((item) => !isCanvasLayout(item));
  return (
    layoutWithMostLayers(boards.filter((board) => !board.hidden)) ?? layoutWithMostLayers(boards)
  );
}
