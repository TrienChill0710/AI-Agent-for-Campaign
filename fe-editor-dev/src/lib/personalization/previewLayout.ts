import { mediaPathOf } from '@makeit-pod/core/artwork/bake/assets';
import {
  isArtworkObjectLayer,
  isLayerMaskGroup,
} from '@makeit-pod/core/artwork/layers/object/schema';
import { getMaskBaseLayer } from '@makeit-pod/core/artwork/layers/object/tree';
import type { SelectableArtworkLayer } from '@makeit-pod/core/artwork/layers/types';
import { isArtworkVectorLayer } from '@makeit-pod/core/artwork/layers/vector/schema';
import type {
  ArtworkLayoutBackgroundConfig,
  ArtworkLayoutItem,
} from '@makeit-pod/core/artwork/model/layout';
import { DEFAULT_LAYOUT_BACKGROUND } from '@makeit-pod/core/artwork/model/layoutDefaults';
import type { PersonalizationValues } from '@makeit-pod/core/artwork/layers/personalization';
import { applyPersonalization } from '@makeit-pod/core/personalization/layerPersonalization';
import { sessionSourceAlias } from '@/lib/artwork/bakedLayerSpec';
import { artworkLayerSet, isSelectableArtworkLayer } from '@/lib/artwork/layerSet';
import { withOptionTargetStates } from './optionLayers';
import type { PreviewLayerStates, PreviewLayerValues } from './previewValues';

const WHITE_BACKGROUND: ArtworkLayoutBackgroundConfig = {
  ...DEFAULT_LAYOUT_BACKGROUND,
  mode: 'white',
};

const TRANSPARENT_BACKGROUND: ArtworkLayoutBackgroundConfig = {
  ...DEFAULT_LAYOUT_BACKGROUND,
  mode: 'transparent',
};

type SourceSize = { width: number; height: number };
export type PreviewSourceInfo = { isVector: boolean; size: SourceSize | null };
export type PreviewSourceSizes = ReadonlyMap<string, PreviewSourceInfo>;

/**
 * The layer's buyer values, each source with what measuring it found. A source that is no
 * media path (a `blob:` upload, an outside URL) goes by its session alias: the baker only
 * draws stored files, so the preview bakes it as one and `renderArtworkTexture` loads the
 * real URL back. Works for any kind, whatever field it puts the source in.
 */
function withSources(values: PreviewLayerValues, sizes: PreviewSourceSizes): PersonalizationValues {
  return Object.fromEntries(
    Object.entries(values).map(([facet, value]) => {
      if (!value?.src) return [facet, value];
      const info = sizes.get(value.src);
      const src = mediaPathOf(value.src) ? value.src : sessionSourceAlias(value.src);
      return [facet, { ...value, src, ...(info ? { source: info } : {}) }];
    }),
  );
}

function mapLayers(
  layers: readonly unknown[],
  mapLeaf: (layer: SelectableArtworkLayer) => SelectableArtworkLayer | null,
): SelectableArtworkLayer[] {
  return layers.flatMap((layer): SelectableArtworkLayer[] => {
    if (!isSelectableArtworkLayer(layer)) return [];
    if (!isArtworkObjectLayer(layer)) {
      const mapped = mapLeaf(layer);
      return mapped ? [mapped] : [];
    }
    const maskBase = isLayerMaskGroup(layer) ? getMaskBaseLayer(layer) : null;
    const mapped = mapLayers(
      maskBase ? layer.layers.filter((child) => child !== maskBase) : layer.layers,
      mapLeaf,
    );
    if (mapped.length === 0) return [];
    return [{ ...layer, layers: maskBase ? [...mapped, maskBase] : mapped }];
  });
}

export function previewLayoutOf(
  board: ArtworkLayoutItem,
  layerIds: ReadonlySet<string> | null,
  isTransparent = false,
): ArtworkLayoutItem {
  return {
    ...board,
    background: isTransparent ? TRANSPARENT_BACKGROUND : WHITE_BACKGROUND,
    layers: layerIds
      ? mapLayers(board.layers ?? [], (layer) => (layerIds.has(layer.id) ? layer : null))
      : board.layers,
  };
}

/** A buyer source to measure, and whether it may be an SVG (it is on a vector layer). */
export type PreviewSource = { src: string; mayBeVector: boolean };

/**
 * Every buyer source the preview shows, to measure before applying (any layer kind). Only
 * a vector layer's source may be an SVG: sniffing one means fetching it as text, which is
 * wasted on a raster photo, so every other source is measured as an image.
 */
export function listPreviewSources(
  board: ArtworkLayoutItem,
  states: PreviewLayerStates,
): PreviewSource[] {
  const sources = new Map<string, boolean>();
  mapLayers(board.layers ?? [], (layer) => {
    const state = states.get(layer.id);
    if (state && !state.hidden) {
      const mayBeVector = isArtworkVectorLayer(layer);
      for (const value of Object.values(state.values)) {
        if (value?.src) sources.set(value.src, (sources.get(value.src) ?? false) || mayBeVector);
      }
    }
    return layer;
  });
  return [...sources].map(([src, mayBeVector]) => ({ src, mayBeVector }));
}

export function applyPreviewLayerStates(
  board: ArtworkLayoutItem,
  states: PreviewLayerStates,
  sizes: PreviewSourceSizes,
): ArtworkLayoutItem {
  if (states.size === 0) return board;
  const linked = withOptionTargetStates(board.layers ?? [], states);
  return {
    ...board,
    layers: mapLayers(board.layers ?? [], (layer) => {
      const state = linked.get(layer.id);
      if (!state) return layer;
      if (state.hidden) return null;
      return applyPersonalization(artworkLayerSet, layer, withSources(state.values, sizes));
    }),
  };
}
