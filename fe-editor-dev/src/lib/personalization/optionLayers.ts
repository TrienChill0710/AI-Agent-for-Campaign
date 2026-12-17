import { isArtworkObjectLayer } from '@makeit-pod/core/artwork/layers/object/schema';
import type { SelectableArtworkLayer } from '@makeit-pod/core/artwork/layers/types';
import { isSelectableArtworkLayer, layerCampaignOf } from '@/lib/artwork/layerSet';

type Layer = SelectableArtworkLayer;

const campaignOf = (layer: Layer) => layerCampaignOf(layer);

function leaves(tree: readonly unknown[], out: Layer[] = []): Layer[] {
  for (const node of tree) {
    if (!isSelectableArtworkLayer(node)) continue;
    if (isArtworkObjectLayer(node)) leaves(node.layers, out);
    else out.push(node);
  }
  return out;
}

function locate(
  tree: readonly unknown[],
  id: string,
): { node: Layer; siblings: readonly unknown[] } | null {
  for (const node of tree) {
    if (!isSelectableArtworkLayer(node)) continue;
    if (node.id === id) return { node, siblings: tree };
    if (isArtworkObjectLayer(node)) {
      const found = locate(node.layers, id);
      if (found) return found;
    }
  }
  return null;
}

export const isOptionGroup = (node: Layer): boolean =>
  isArtworkObjectLayer(node) &&
  leaves(node.layers).some((leaf) => campaignOf(leaf)?.sourcesGroupOption?.(leaf) === true);

export function optionTargetIds(tree: readonly unknown[], layerId: string): string[] {
  const found = locate(tree, layerId);
  if (!found) return [layerId];
  const { node, siblings } = found;
  if (isOptionGroup(node) && isArtworkObjectLayer(node)) {
    return leaves(node.layers)
      .filter((leaf) => campaignOf(leaf)?.sourcesGroupOption)
      .map((leaf) => leaf.id);
  }
  const isLinked = campaignOf(node)?.isLinked;
  if (!isLinked) return [layerId];
  return siblings
    .filter((other): other is Layer => isSelectableArtworkLayer(other))
    .filter((other) => other.id === layerId || isLinked(node, other))
    .map((other) => other.id);
}

export function withOptionTargetStates<S>(
  tree: readonly unknown[],
  states: ReadonlyMap<string, S>,
): ReadonlyMap<string, S> {
  let out: Map<string, S> | null = null;
  for (const [id, state] of states) {
    for (const target of optionTargetIds(tree, id)) {
      if (states.has(target)) continue;
      out ??= new Map(states);
      if (!out.has(target)) out.set(target, state);
    }
  }
  return out ?? states;
}

export function optionHighlightIds(tree: readonly unknown[], layerId: string): string[] {
  const found = locate(tree, layerId);
  if (found && isOptionGroup(found.node) && isArtworkObjectLayer(found.node)) {
    return leaves(found.node.layers).map((leaf) => leaf.id);
  }
  return optionTargetIds(tree, layerId);
}
