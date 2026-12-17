import { isNodeHidden } from '@makeit-pod/core/artwork/engines/scene/visibility';
import {
  isArtworkObjectLayer,
  isLayerMaskGroup,
} from '@makeit-pod/core/artwork/layers/object/schema';
import { getMaskBaseLayer } from '@makeit-pod/core/artwork/layers/object/tree';
import { artworkLayerSet, isSelectableArtworkLayer } from '@/lib/artwork/layerSet';
import { optionTypeFromApi } from '@/lib/campaign/campaignOptionSets';
import { isOptionGroup } from './optionLayers';
import type { SelectableArtworkLayer } from '@makeit-pod/core/artwork/layers/types';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import type { Rect } from '@makeit-pod/core/shared/geometry/bounds';
import type { OptionType } from '@makeit-pod/core/personalization/options/types';
import {
  isPersonalizableLayer,
  layerOptionPlan,
  personalizationDisplayName,
} from '@makeit-pod/core/personalization/layerPersonalization';

/**
 * Layers the editor's Personalize mode can switch between: those whose kind lets buyers
 * change them (its definition's `personalization`), plugin kinds included.
 */
export function isEditorPersonalizeSwitchableLayer(layer: SelectableArtworkLayer): boolean {
  return isPersonalizableLayer(artworkLayerSet, layer);
}

function collectLeafLayers(
  layers: readonly unknown[],
  accept: (layer: SelectableArtworkLayer) => boolean,
  out: SelectableArtworkLayer[] = [],
): SelectableArtworkLayer[] {
  for (const layer of layers) {
    if (!isSelectableArtworkLayer(layer) || isNodeHidden(layer)) continue;
    if ('locked' in layer && layer.locked && !isArtworkObjectLayer(layer)) continue;
    const children = (layer as { layers?: readonly unknown[] }).layers;
    if (children && children.length > 0) {
      const maskBase = isLayerMaskGroup(layer) ? getMaskBaseLayer(layer) : null;
      collectLeafLayers(
        maskBase ? children.filter((child) => child !== maskBase) : children,
        accept,
        out,
      );
    } else if (accept(layer)) {
      out.push(layer);
    }
  }
  return out;
}

function collectNodes(
  layers: readonly unknown[],
  accept: (layer: SelectableArtworkLayer) => boolean,
  out: SelectableArtworkLayer[] = [],
): SelectableArtworkLayer[] {
  for (const layer of layers) {
    if (!isSelectableArtworkLayer(layer) || isNodeHidden(layer)) continue;
    if (accept(layer)) out.push(layer);
    else if (isArtworkObjectLayer(layer)) collectNodes(layer.layers, accept, out);
  }
  return out;
}

export const collectPersonalizeLayers = (
  layers: readonly unknown[],
  out: SelectableArtworkLayer[] = [],
): SelectableArtworkLayer[] => collectLeafLayers(layers, isEditorPersonalizeSwitchableLayer, out);

/**
 * The type of the baseline option be-editor makes for `layer`; an image swatch for a layer
 * it makes none for (a QR code with only a buyer logo).
 */
export function elementOptionTypeOf(layer: SelectableArtworkLayer): OptionType {
  const baseline = layerOptionPlan(artworkLayerSet, layer).find(
    (option) => option.facet === 'BASELINE',
  );
  return baseline && baseline.type !== 'STAR_MAP_SEARCH'
    ? optionTypeFromApi(baseline.type)
    : 'image_vector_swatch';
}

export interface DesignElementPlacement {
  layerId: string;
  bounds: Rect | null;
}

export interface DesignElementSource {
  id: string;
  name: string;
  type: OptionType;
  /** The layer itself (its first placement): its option plan picks the buyer field, its kind checks the value. */
  layer: SelectableArtworkLayer;
  boardId: string;
  layerId: string;
  sharedLayerId: string | null;
  bounds: Rect | null;
  layoutIds: string[];
  placements: Record<string, DesignElementPlacement>;
}

const layerDisplayName = (layer: SelectableArtworkLayer): string => {
  const name = (layer as { name?: unknown }).name;
  if (typeof name === 'string' && name.trim()) return name;
  const configName = (layer as { config?: { name?: unknown } }).config?.name;
  if (typeof configName === 'string' && configName.trim()) return configName;
  return personalizationDisplayName(artworkLayerSet, layer) ?? 'Layer';
};

const boundsPercentOf = (
  layer: { xCoordinate: number; yCoordinate: number; width: number; height: number },
  board: ArtworkLayoutItem,
): Rect | null => {
  if (board.width <= 0 || board.height <= 0) return null;
  return {
    x: (layer.xCoordinate / board.width) * 100,
    y: (layer.yCoordinate / board.height) * 100,
    width: (layer.width / board.width) * 100,
    height: (layer.height / board.height) * 100,
  };
};

export function listDesignElementSources(
  boards: readonly ArtworkLayoutItem[],
  sharedLayerIdOf: (layerId: string) => string | null | undefined,
  apiIdOf: (layerId: string) => string | undefined = () => undefined,
): DesignElementSource[] {
  const byId = new Map<string, DesignElementSource>();
  for (const board of boards) {
    const optionGroups = collectNodes(board.layers ?? [], isOptionGroup);
    for (const layer of [...collectLeafLayers(board.layers ?? [], () => true), ...optionGroups]) {
      const type = elementOptionTypeOf(layer);
      const sharedLayerId = sharedLayerIdOf(layer.id) ?? null;
      const id = sharedLayerId ?? apiIdOf(layer.id) ?? layer.id;
      const placement: DesignElementPlacement = {
        layerId: layer.id,
        bounds: boundsPercentOf(layer, board),
      };
      const existing = byId.get(id);
      if (existing) {
        if (!existing.layoutIds.includes(board.id)) existing.layoutIds.push(board.id);
        existing.placements[board.id] ??= placement;
        continue;
      }
      byId.set(id, {
        id,
        name: layerDisplayName(layer),
        type,
        layer,
        boardId: board.id,
        layerId: layer.id,
        sharedLayerId,
        bounds: placement.bounds,
        layoutIds: [board.id],
        placements: { [board.id]: placement },
      });
    }
  }
  return [...byId.values()];
}

export function boundsInSquareOf(
  bounds: Rect,
  board: Pick<ArtworkLayoutItem, 'width' | 'height'>,
): Rect {
  const side = Math.max(board.width, board.height);
  if (side <= 0) return bounds;
  const fitWidth = (board.width / side) * 100;
  const fitHeight = (board.height / side) * 100;
  return {
    x: (100 - fitWidth) / 2 + (bounds.x * fitWidth) / 100,
    y: (100 - fitHeight) / 2 + (bounds.y * fitHeight) / 100,
    width: (bounds.width * fitWidth) / 100,
    height: (bounds.height * fitHeight) / 100,
  };
}
