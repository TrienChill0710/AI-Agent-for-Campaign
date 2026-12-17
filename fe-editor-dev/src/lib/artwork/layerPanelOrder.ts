import { isLayerMaskGroup } from '@makeit-pod/core/artwork/layers/object/schema';
import type {
  ArtworkLayoutItem,
  ArtworkPersistedLayer,
} from '@makeit-pod/core/artwork/model/layout';

export function toPanelOrder<T>(layers: readonly T[], keepLastAtBottom = false): T[] {
  const ordered = [...layers].reverse();
  if (keepLastAtBottom && ordered.length > 1) ordered.push(ordered.shift() as T);
  return ordered;
}

function toPanelLayersDeep(
  layers: readonly ArtworkPersistedLayer[],
  keepLastAtBottom = false,
): ArtworkPersistedLayer[] {
  return toPanelOrder(layers, keepLastAtBottom).map((layer) => {
    const children = (layer as { layers?: ArtworkPersistedLayer[] }).layers;
    if (layer.type !== 'OBJECT' || !Array.isArray(children) || children.length === 0) return layer;
    return {
      ...layer,
      layers: toPanelLayersDeep(children, isLayerMaskGroup(layer)),
    } as ArtworkPersistedLayer;
  });
}

export function toPanelLayouts(layouts: readonly ArtworkLayoutItem[]): ArtworkLayoutItem[] {
  return layouts.map((layout) =>
    layout.layers ? { ...layout, layers: toPanelLayersDeep(layout.layers) } : layout,
  );
}

export function toArrayInsertIndex(siblingCount: number, panelIndex: number): number {
  return Math.max(0, siblingCount - panelIndex);
}
