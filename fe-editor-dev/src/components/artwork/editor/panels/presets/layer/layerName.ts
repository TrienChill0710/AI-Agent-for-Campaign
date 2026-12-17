import type { ArtworkPersistedLayer } from '@makeit-pod/core/artwork/model/layout';
import { layerUIOf } from '@/components/artwork/editor/layers/layerUIOf';
import {
  type LayerSiblings,
  resolveLayerName,
  resolveLayerSearchTerms,
} from '@/lib/artwork/layerName';
import { unreadableRuntimeLayerOf } from '@/lib/artwork/runtimePlugins/unreadable';

function kindLabel(layer: ArtworkPersistedLayer): string {
  const label = layerUIOf(layer)?.label;
  if (label) return label;
  // A runtime plugin layer whose version is missing: say which, and that it is not drawn.
  const unreadable = unreadableRuntimeLayerOf(layer);
  if (unreadable) return `${unreadable.pluginId} ${unreadable.version} (can't be displayed)`;
  return layer.type ?? 'LAYER';
}

export function getLayerName(layer: ArtworkPersistedLayer, boardLayers: LayerSiblings): string {
  return resolveLayerName(layer, { kindLabel: kindLabel(layer), boardLayers });
}

export function getLayerSearchTerms(
  layer: ArtworkPersistedLayer,
  boardLayers: LayerSiblings,
): string[] {
  return resolveLayerSearchTerms(layer, { kindLabel: kindLabel(layer), boardLayers });
}
