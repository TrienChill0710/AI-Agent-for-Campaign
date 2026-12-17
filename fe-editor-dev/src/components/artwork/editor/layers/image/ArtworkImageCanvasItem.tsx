'use client';

import type React from 'react';
import { memo, useEffect, useMemo, useRef } from 'react';
import ArtworkLayerFrame from '@/components/artwork/editor/layers/shared/ArtworkLayerFrame';
import LayerShimmerAnchor from '@/components/artwork/editor/layers/shared/LayerShimmerAnchor';
import { BakedMediaNode } from '@/components/artwork/editor/layers/shared/BakedMediaNode';
import PlaceholderEmptyStateTile from '@/components/artwork/editor/layers/shared/PlaceholderEmptyStateTile';
import { useBakedMediaContent } from '@/components/artwork/editor/layers/shared/useBakedMediaContent';
import toast from '@/components/system/Toast/Toast';
import { bakeImageLayer } from '@makeit-pod/core/artwork/layers/image/bake';
import { isSessionOnlySrc } from '@makeit-pod/core/shared/mediaPath';
import { useIsLayerUploading } from '@/hooks/artwork/editor/useLayerUploadStatus';
import { sessionSourceAlias } from '@/lib/artwork/bakedLayerSpec';
import type { ImagePlaceholderTileKind } from '@/lib/artwork/placeholderTile';

import type { ArtworkImageLayer } from '@makeit-pod/core/artwork/layers/image/schema';
import { createLayerPropsComparator } from '@/components/artwork/editor/layers/shared/createLayerPropsComparator';
import type { CanvasItemProps } from '@/components/artwork/editor/layers/shared/types';

const MIN_IMAGE_SIZE = 20;

/** The image as the render server draws it: baked at the display box, painted into Konva. */
function BakedImage({
  layer,
  src,
  width,
  height,
}: {
  layer: ArtworkImageLayer;
  src: string;
  width: number;
  height: number;
}) {
  // A session-only source (test image, preview) is never saved: bake it under an alias.
  const bakeable = useMemo(() => {
    const bakeSrc = isSessionOnlySrc(src) ? sessionSourceAlias(src) : src;
    return bakeSrc === layer.src ? layer : { ...layer, src: bakeSrc };
  }, [layer, src]);
  const hasSize = Boolean(layer.naturalWidth && layer.naturalHeight);
  const { content, status } = useBakedMediaContent(
    bakeable,
    bakeImageLayer,
    { width, height },
    hasSize ? undefined : src,
  );

  const failedSrcRef = useRef<string | null>(null);
  useEffect(() => {
    if (status !== 'failed' || failedSrcRef.current === src) return;
    failedSrcRef.current = src;
    toast.danger('Could not display this image. The file may be missing or not stored here.');
  }, [status, src]);

  return <BakedMediaNode content={content} status={status} width={width} height={height} />;
}

type ArtworkImageCanvasItemProps = CanvasItemProps<ArtworkImageLayer>;

export default memo(
  function ArtworkImageCanvasItem({
    layoutId,
    layer,
    isSelected,
    isMultiSelected = false,
    ancestorRotation = 0,
    onSelect,
    onDragStart,
    onDragEndSelect,
    onDragStateChange,
    onLayerDragMove,
    onSnapDragMove,
    zoom,
    onContextMenu,
  }: ArtworkImageCanvasItemProps): React.ReactElement {
    const imageSrc = layer.src ?? (typeof layer.config?.src === 'string' ? layer.config.src : '');
    const isUploading = useIsLayerUploading(layer.id);

    const isDynamicLayer = layer.config?.dynamic === true;
    const isPlaceholderLayer = layer.config?.placeholder === true;
    const isPlaceholderImageLoading =
      layer.type === 'IMAGE' &&
      isPlaceholderLayer &&
      layer.config?.testedWithImage === true &&
      !imageSrc;
    const isPlaceholderEmpty = isPlaceholderLayer && !layer.config?.testedWithImage;
    const isDynamicUnlinked = isDynamicLayer && !layer.config?.customDynamicImage && !imageSrc;
    const isEmptyState = isPlaceholderEmpty || isDynamicUnlinked;
    const emptyTileKind: ImagePlaceholderTileKind = isPlaceholderEmpty
      ? 'add-image'
      : 'link-image-library';

    const prevSrcRef = useRef(imageSrc);
    useEffect(() => {
      const prev = prevSrcRef.current;

      if (prev !== imageSrc && prev?.startsWith('blob:')) {
        URL.revokeObjectURL(prev);
      }
      prevSrcRef.current = imageSrc;
    }, [imageSrc]);

    return (
      <ArtworkLayerFrame
        layoutId={layoutId}
        layer={layer}
        isSelected={isSelected}
        isMultiSelected={isMultiSelected}
        ancestorRotation={ancestorRotation}
        minSize={MIN_IMAGE_SIZE}
        onSelect={onSelect}
        onDragStart={onDragStart}
        onDragEndSelect={onDragEndSelect}
        onDragStateChange={onDragStateChange}
        onLayerDragMove={onLayerDragMove}
        onSnapDragMove={onSnapDragMove}
        zoom={zoom}
        onContextMenu={onContextMenu}
      >
        {({ width, height }) =>
          isUploading || isPlaceholderImageLoading ? (
            <LayerShimmerAnchor width={width} height={height} />
          ) : isEmptyState ? (
            <PlaceholderEmptyStateTile kind={emptyTileKind} width={width} height={height} />
          ) : imageSrc ? (
            <BakedImage layer={layer} src={imageSrc} width={width} height={height} />
          ) : null
        }
      </ArtworkLayerFrame>
    );
  },
  createLayerPropsComparator([
    // The bake fits the file by its natural size.
    'naturalWidth',
    'naturalHeight',
    'config.src',
    'transform.flipX',
    'transform.flipY',
    'config.placeholder',
    'config.dynamic',
    'config.testedWithImage',
    'config.customDynamicImage',
  ]),
);
