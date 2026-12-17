import { findNodeContext, flattenLeaves } from '@makeit-pod/core/artwork/engines/scene/tree';
import {
  type ArtworkObjectLayer,
  isArtworkObjectLayer,
} from '@makeit-pod/core/artwork/layers/object/schema';
import type { SelectableArtworkLayer } from '@makeit-pod/core/artwork/layers/types';
import type { ArtworkSelectedLayer } from '@makeit-pod/core/artwork/model/layerKind';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { isSelectableArtworkLayer } from '@/lib/artwork/layerSet';

export type SelectedLeafTarget = { layoutId: string; layer: SelectableArtworkLayer };

export function resolveSelectedLeafTargets(
  selectedLayers: readonly ArtworkSelectedLayer[],
  layoutItems: readonly ArtworkLayoutItem[],
  expandGroup: (group: ArtworkObjectLayer) => SelectableArtworkLayer[] = (group) =>
    flattenLeaves(group.layers),
): SelectedLeafTarget[] {
  if (selectedLayers.length === 0) return [];
  const targets: SelectedLeafTarget[] = [];
  const seen = new Set<string>();
  for (const layout of layoutItems) {
    const selectable = (layout.layers ?? []).filter(isSelectableArtworkLayer);
    for (const selected of selectedLayers) {
      const context = findNodeContext(selectable, selected.id);
      if (!context) continue;
      const leaves = isArtworkObjectLayer(context.layer)
        ? expandGroup(context.layer)
        : [context.layer];
      for (const layer of leaves) {
        const key = String(layer.id);
        if (seen.has(key)) continue;
        seen.add(key);
        targets.push({ layoutId: layout.id, layer });
      }
    }
  }
  return targets;
}
