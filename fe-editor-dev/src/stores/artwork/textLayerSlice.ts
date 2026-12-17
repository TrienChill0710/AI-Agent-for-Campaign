import type { StoreApi } from 'zustand';
import {
  applyTextResize,
  patchTextContent,
  patchTextFill,
  patchTextFont,
  patchTextLayout,
  patchTextPattern,
  patchTextShadow,
  patchTextStroke,
  setTextWarp,
  type TextResizeEdit,
} from '@makeit-pod/core/artwork/layers/text/commands';
import type { ArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/schema';
import { mapSelectableLayers } from '@makeit-pod/core/artwork/commands/layerTree';
import { patchLayer, type ArtworkCommonLayerSlice } from '@/stores/artwork/commonLayerSlice';
import type { CommonLayerHostState } from '@/stores/artwork/commonLayerSlice';
import type { ArtworkTextWarp } from '@makeit-pod/core/artwork/layers/text/warp/engine/types';
import { createDefaultArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/defaults';
import { artworkLayerSet, artworkTextWarps } from '@/lib/artwork/layerSet';

export type ArtworkLayer = ArtworkTextLayer;

export interface ArtworkTextLayerSlice {
  addTextLayer: (
    layoutId: string,
    x: number,
    y: number,
    options?: { warp?: ArtworkTextWarp },
  ) => string | null;
  updateTextContent: (
    layoutId: string,
    textLayerId: string,
    patch: Partial<ArtworkTextLayer['content']>,
  ) => void;
  updateTextFont: (
    layoutId: string,
    textLayerId: string,
    patch: Partial<ArtworkTextLayer['font']>,
  ) => void;
  updateTextLayout: (
    layoutId: string,
    textLayerId: string,
    patch: Partial<ArtworkTextLayer['layout']>,
  ) => void;
  updateTextBounds: (
    layoutId: string,
    textLayerId: string,
    patch: Partial<Pick<ArtworkTextLayer, 'width' | 'height' | 'rotation' | 'opacity'>>,
    anchor?:
      | 'top-left'
      | 'top-right'
      | 'bottom-left'
      | 'bottom-right'
      | 'top'
      | 'bottom'
      | 'left'
      | 'right',
  ) => void;
  updateTextFill: (
    layoutId: string,
    textLayerId: string,
    patch: Partial<ArtworkTextLayer['fill']>,
  ) => void;
  updateTextStroke: (
    layoutId: string,
    textLayerId: string,
    patch: Partial<ArtworkTextLayer['stroke']>,
  ) => void;
  updateTextShadow: (
    layoutId: string,
    textLayerId: string,
    patch: Partial<ArtworkTextLayer['shadow']>,
  ) => void;
  updateTextPattern: (
    layoutId: string,
    textLayerId: string,
    patch: Partial<ArtworkTextLayer['pattern']>,
  ) => void;
  updateTextWarp: (layoutId: string, textLayerId: string, warp: ArtworkTextWarp) => void;
  /**
   * Coalesced resize update: bounds + position + warp + layout + font in a SINGLE `set()`
   * so one resize move triggers one re-render instead of three or four separate writes.
   */
  resizeTextLayer: (layoutId: string, textLayerId: string, edit: TextResizeEdit) => void;
  batchUpdateTextLayers: (
    edits: Array<{ layoutId: string; layerId: string } & TextResizeEdit>,
  ) => void;
}

export function createArtworkTextLayerSlice<
  TState extends CommonLayerHostState & ArtworkTextLayerSlice & ArtworkCommonLayerSlice,
>(set: StoreApi<TState>['setState'], get: StoreApi<TState>['getState']): ArtworkTextLayerSlice {
  return {
    addTextLayer: (layoutId, x, y, options) => {
      const position = { x, y, zCoordinate: 0 };
      const layer = options?.warp
        ? createDefaultArtworkTextLayer({
            ...position,
            warp: options.warp,
            warps: artworkTextWarps,
          })
        : createDefaultArtworkTextLayer(position);
      return get().addLayer(layoutId, layer);
    },

    updateTextContent: (layoutId, textLayerId, patch) =>
      set(
        (state) =>
          patchLayer(state, layoutId, textLayerId, (layer) =>
            patchTextContent(layer, patch),
          ) as Partial<TState>,
      ),

    updateTextFont: (layoutId, textLayerId, patch) =>
      set(
        (state) =>
          patchLayer(state, layoutId, textLayerId, (layer) =>
            patchTextFont(layer, patch),
          ) as Partial<TState>,
      ),

    updateTextLayout: (layoutId, textLayerId, patch) =>
      set(
        (state) =>
          patchLayer(state, layoutId, textLayerId, (layer) =>
            patchTextLayout(layer, patch),
          ) as Partial<TState>,
      ),

    updateTextBounds: (layoutId, textLayerId, patch, _anchor?) => {
      get().updateLayerBounds(layoutId, textLayerId, patch);
    },

    updateTextFill: (layoutId, textLayerId, patch) =>
      set(
        (state) =>
          patchLayer(state, layoutId, textLayerId, (layer) =>
            patchTextFill(layer, patch),
          ) as Partial<TState>,
      ),

    updateTextStroke: (layoutId, textLayerId, patch) =>
      set(
        (state) =>
          patchLayer(state, layoutId, textLayerId, (layer) =>
            patchTextStroke(layer, patch),
          ) as Partial<TState>,
      ),

    updateTextShadow: (layoutId, textLayerId, patch) =>
      set(
        (state) =>
          patchLayer(state, layoutId, textLayerId, (layer) =>
            patchTextShadow(layer, patch),
          ) as Partial<TState>,
      ),

    updateTextPattern: (layoutId, textLayerId, patch) =>
      set(
        (state) =>
          patchLayer(state, layoutId, textLayerId, (layer) =>
            patchTextPattern(layer, patch),
          ) as Partial<TState>,
      ),

    updateTextWarp: (layoutId, textLayerId, warp) =>
      set(
        (state) =>
          patchLayer(state, layoutId, textLayerId, (layer) =>
            setTextWarp(layer, warp),
          ) as Partial<TState>,
      ),

    resizeTextLayer: (layoutId, textLayerId, edit) =>
      set(
        (state) =>
          patchLayer(state, layoutId, textLayerId, (layer) =>
            applyTextResize(layer, edit),
          ) as Partial<TState>,
      ),

    batchUpdateTextLayers: (edits) =>
      set(
        (state) =>
          ({
            layoutItems: state.layoutItems.map((item) => {
              const relevant = edits.filter((e) => e.layoutId === item.id);
              if (relevant.length === 0) return item;
              return relevant.reduce(
                (acc, edit) => {
                  acc.layers = mapSelectableLayers(
                    artworkLayerSet,
                    acc.layers,
                    edit.layerId,
                    (layer) => applyTextResize(layer, edit),
                  );
                  return acc;
                },
                { ...item },
              );
            }),
          }) as Partial<TState>,
      ),
  };
}
