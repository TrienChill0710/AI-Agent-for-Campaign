import toast from '@/components/system/Toast/Toast';
import {
  computeInsertionPlacement,
  type InsertionPoint,
  type InsertionRect,
  type InsertionSize,
} from '@makeit-pod/core/artwork/insertion/insertionSizing';
import { DEFAULT_VECTOR_LAYER_NAME } from '@/lib/artwork/layerName';
import { inspectVectorSource } from '@/lib/artwork/vectorSource';
import type { ArtworkLayoutCamera, ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';

import {
  type LibraryAssetRef,
  vectorPresetConfig,
  type VectorPresetKind,
} from '@makeit-pod/core/personalization/library';

export type VectorPresetDragItem = LibraryAssetRef & {
  /** The library vector's catalog id, kept on the layer as `assetId`. */
  id?: number;
  src: string;
  isMonochrome?: boolean;
};

type InsertVectorLayerParams = {
  board: ArtworkLayoutItem;
  viewport: InsertionSize;
  camera: Pick<ArtworkLayoutCamera, 'zoom'>;
  src?: string;
  /** Catalog id of a library vector. */
  assetId?: number;
  kind?: VectorPresetKind;
  name?: string;
  library?: LibraryAssetRef;
  isMonochrome?: boolean;
  dropPoint?: InsertionPoint | null;
  visibleRect?: InsertionRect | null;
  existingCount?: number;
  snapPlacement?: (placement: InsertionRect) => InsertionPoint;
};

export async function insertVectorLayer({
  board,
  viewport,
  camera,
  src,
  assetId,
  kind = 'vector',
  name,
  library,
  isMonochrome,
  dropPoint = null,
  visibleRect = null,
  existingCount = 0,
  snapPlacement,
}: InsertVectorLayerParams): Promise<string | null> {
  const vector = src ? await inspectVectorSource(src) : null;
  if (src && !vector) {
    toast.danger('Could not display this vector. The file may not be a valid SVG.');
    return null;
  }
  const intrinsic = vector?.size ?? null;

  const placement = computeInsertionPlacement({
    board,
    viewport,
    camera,
    intrinsic,
    kind: 'vector',
    dropPoint,
    visibleRect,
    existingCount,
  });
  const origin = snapPlacement?.(placement) ?? placement;

  const store = useArtworkEditorStore.getState();
  const layerId = store.addVectorLayer(board.id, origin.x, origin.y, {
    src,
    assetId,
    config: vectorPresetConfig(
      kind,
      name ?? (kind === 'vector' ? DEFAULT_VECTOR_LAYER_NAME : undefined),
      src,
      library,
    ),
    isMonochrome,
    naturalWidth: intrinsic?.width,
    naturalHeight: intrinsic?.height,
    width: placement.width,
    height: placement.height,
  });
  if (!layerId) return null;

  store.commitCanvas();
  return layerId;
}
