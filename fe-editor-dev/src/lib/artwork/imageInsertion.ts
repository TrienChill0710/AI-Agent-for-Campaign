import {
  computeInsertionPlacement,
  type InsertionPoint,
  type InsertionRect,
  type InsertionSize,
} from '@makeit-pod/core/artwork/insertion/insertionSizing';
import type { ArtworkLayoutCamera, ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { inspectImageSource } from '@/lib/artwork/imageSource';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';

export type ImagePresetKind = 'image' | 'dynamic-image' | 'placeholder';

export const PLACEHOLDER_CANVAS_SRC = '/images/image-layer/image-placeholder-canvas.png';

type InsertImageLayerParams = {
  board: ArtworkLayoutItem;
  viewport: InsertionSize;
  camera: Pick<ArtworkLayoutCamera, 'zoom'>;
  src: string;
  kind?: ImagePresetKind;
  name?: string;
  dropPoint?: InsertionPoint | null;
  visibleRect?: InsertionRect | null;
  existingCount?: number;
};

export async function insertImageLayer({
  board,
  viewport,
  camera,
  src,
  kind = 'image',
  name,
  dropPoint = null,
  visibleRect = null,
  existingCount = 0,
}: InsertImageLayerParams): Promise<string | null> {
  const intrinsic = src && kind !== 'placeholder' ? await inspectImageSource(src) : null;

  const placement = computeInsertionPlacement({
    board,
    viewport,
    camera,
    intrinsic,
    kind: 'image',
    dropPoint,
    existingCount,
    visibleRect,
  });

  const named = name ? { name } : {};
  const config =
    kind === 'placeholder'
      ? { placeholder: true, ...named, allowUpload: true }
      : kind === 'dynamic-image'
        ? {
            dynamic: true,
            ...named,
            allowUpload: true,
            ...(src ? { customDynamicImage: true } : {}),
          }
        : named;

  const store = useArtworkEditorStore.getState();
  const layerId = store.addImageLayer(
    board.id,
    placement.x,
    placement.y,
    src || undefined,
    config,
    placement.width,
    placement.height,
    intrinsic ? { naturalWidth: intrinsic.width, naturalHeight: intrinsic.height } : undefined,
  );
  if (!layerId) return null;

  store.commitCanvas();
  return layerId;
}
