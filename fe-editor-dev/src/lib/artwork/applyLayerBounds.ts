import {
  type ArtworkObjectLayer,
  isArtworkObjectLayer,
} from '@makeit-pod/core/artwork/layers/object/schema';
import type { SelectableArtworkLayer } from '@makeit-pod/core/artwork/layers/types';
import { isArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/schema';
import { type TextBox, planTextBoxResize } from '@makeit-pod/core/artwork/layers/text/resize';
import {
  clampObjectSize,
  scaleObjectChildren,
} from '@makeit-pod/core/artwork/commands/objectResize';
import type { ArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/schema';
import type { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import { editorTextMeasurements } from '@/lib/artwork/textMeasurements';
import { artworkTextWarps } from '@/lib/artwork/layerSet';

export type ArtworkStore = ReturnType<typeof useArtworkEditorStore.getState>;

export type BoundsPatch = {
  xCoordinate?: number;
  yCoordinate?: number;
  width?: number;
  height?: number;
  rotation?: number;
};

/** A direct resize of a text layer's box: the warp's plan when warped, else the box only. */
export function resizeTextLayerBox(
  store: Pick<ArtworkStore, 'resizeTextLayer' | 'updateTextBounds'>,
  layoutId: string,
  layer: ArtworkTextLayer,
  box: TextBox,
): void {
  const edit = planTextBoxResize(artworkTextWarps, layer, box);
  if (edit) store.resizeTextLayer(layoutId, layer.id, edit);
  else store.updateTextBounds(layoutId, layer.id, box);
}

function writeScaledChild(
  store: ArtworkStore,
  layoutId: string,
  prev: SelectableArtworkLayer,
  next: SelectableArtworkLayer,
): void {
  if (isArtworkObjectLayer(prev) && isArtworkObjectLayer(next)) {
    for (let i = 0; i < prev.layers.length; i += 1) {
      writeScaledChild(store, layoutId, prev.layers[i], next.layers[i]);
    }
    store.updateLayerBounds(layoutId, prev.id, {
      xCoordinate: next.xCoordinate,
      yCoordinate: next.yCoordinate,
      width: next.width,
      height: next.height,
    });
    return;
  }

  if (isArtworkTextLayer(prev) && isArtworkTextLayer(next)) {
    store.resizeTextLayer(layoutId, prev.id, {
      bounds: { width: next.width, height: next.height, rotation: prev.rotation },
      position: { x: next.xCoordinate, y: next.yCoordinate },
      font: { size: next.font.size },
      ...(next.warp.type === 'none' ? {} : { warp: next.warp }),
    });
    return;
  }

  store.updateLayerBounds(layoutId, prev.id, {
    xCoordinate: next.xCoordinate,
    yCoordinate: next.yCoordinate,
    width: next.width,
    height: next.height,
  });
}

function applyObjectBounds(
  store: ArtworkStore,
  layoutId: string,
  layer: ArtworkObjectLayer,
  patch: BoundsPatch,
): void {
  const hasResize = patch.width != null || patch.height != null;
  const nextWidth = clampObjectSize(patch.width ?? layer.width);
  const nextHeight = clampObjectSize(patch.height ?? layer.height);

  if (hasResize) {
    const children = scaleObjectChildren(
      artworkTextWarps,
      editorTextMeasurements,
      layer,
      nextWidth,
      nextHeight,
    );
    for (let i = 0; i < layer.layers.length; i += 1) {
      writeScaledChild(store, layoutId, layer.layers[i], children[i]);
    }
  }

  store.updateLayerBounds(layoutId, layer.id, {
    ...patch,
    ...(hasResize ? { width: nextWidth, height: nextHeight } : {}),
  });
}

export function applyLayerBounds(
  store: ArtworkStore,
  layoutId: string,
  layer: SelectableArtworkLayer,
  patch: BoundsPatch,
): void {
  if (isArtworkObjectLayer(layer)) {
    applyObjectBounds(store, layoutId, layer, patch);
    return;
  }

  if (isArtworkTextLayer(layer)) {
    if (patch.xCoordinate != null || patch.yCoordinate != null) {
      store.moveLayer(
        layoutId,
        layer.id,
        Math.round(patch.xCoordinate ?? layer.xCoordinate),
        Math.round(patch.yCoordinate ?? layer.yCoordinate),
      );
    }
    if (patch.width != null || patch.height != null || patch.rotation != null) {
      const nextWidth = patch.width ?? layer.width;
      const nextHeight = patch.height ?? layer.height;
      const nextRotation = patch.rotation ?? layer.rotation;
      const box = { width: nextWidth, height: nextHeight, rotation: nextRotation };
      if (patch.width != null || patch.height != null) {
        resizeTextLayerBox(store, layoutId, layer, box);
      } else {
        store.updateTextBounds(layoutId, layer.id, box);
      }
    }
    return;
  }
  store.updateLayerBounds(layoutId, layer.id, patch);
}
