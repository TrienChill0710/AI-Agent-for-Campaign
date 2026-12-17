import type { StoreApi } from 'zustand';
import {
  patchLayer,
  type ArtworkCommonLayerSlice,
  type PerKindLayerHostState,
} from '@/stores/artwork/commonLayerSlice';
import type { ArtworkVectorColorMode } from '@makeit-pod/core/artwork/layers/vector/schema';
import type { ArtworkColor } from '@makeit-pod/core/artwork/model/layer.base';

export interface ArtworkVectorSourcePayload {
  src: string;
  /** The new source's stored file: a library vector (`assetId`) or an artwork upload. Both are
   * replaced together, so the layer never keeps the previous source's id. */
  assetId?: number;
  artworkAssetId?: number;
  naturalWidth: number;
  naturalHeight: number;
  isMonochrome: boolean;
}

export interface ArtworkVectorLayerSlice {
  setVectorColorMode: (
    layoutId: string,
    layerId: string,
    colorMode: ArtworkVectorColorMode,
  ) => void;
  setVectorFill: (layoutId: string, layerId: string, fill: ArtworkColor | undefined) => void;
  replaceVectorSource: (
    layoutId: string,
    layerId: string,
    source: ArtworkVectorSourcePayload,
  ) => void;
}

export function createArtworkVectorLayerSlice<
  TState extends PerKindLayerHostState & ArtworkVectorLayerSlice & ArtworkCommonLayerSlice,
>(set: StoreApi<TState>['setState']): ArtworkVectorLayerSlice {
  return {
    setVectorColorMode: (layoutId, layerId, colorMode) =>
      set(
        (state) =>
          patchLayer(state, layoutId, layerId, (layer) =>
            colorMode === 'single' && !layer.isMonochrome ? layer : { ...layer, colorMode },
          ) as Partial<TState>,
      ),

    setVectorFill: (layoutId, layerId, fill) =>
      set(
        (state) =>
          patchLayer(state, layoutId, layerId, (layer) => ({ ...layer, fill })) as Partial<TState>,
      ),

    replaceVectorSource: (layoutId, layerId, source) =>
      set(
        (state) =>
          patchLayer(state, layoutId, layerId, (layer) => ({
            ...layer,
            src: source.src,
            assetId: source.assetId,
            artworkAssetId: source.artworkAssetId,
            naturalWidth: source.naturalWidth,
            naturalHeight: source.naturalHeight,
            isMonochrome: source.isMonochrome,
            colorMode: source.isMonochrome ? layer.colorMode : 'full',
          })) as Partial<TState>,
      ),
  };
}
