'use client';

import type React from 'react';
import { memo, useEffect, useMemo, useRef } from 'react';
import ArtworkLayerFrame from '@/components/artwork/editor/layers/shared/ArtworkLayerFrame';
import LayerShimmerAnchor from '@/components/artwork/editor/layers/shared/LayerShimmerAnchor';
import { BakedMediaNode } from '@/components/artwork/editor/layers/shared/BakedMediaNode';
import PlaceholderEmptyStateTile from '@/components/artwork/editor/layers/shared/PlaceholderEmptyStateTile';
import { useBakedMediaContent } from '@/components/artwork/editor/layers/shared/useBakedMediaContent';
import { bakeVectorLayer } from '@makeit-pod/core/artwork/layers/vector/bake';
import { isSessionOnlySrc } from '@makeit-pod/core/shared/mediaPath';
import { sessionSourceAlias } from '@/lib/artwork/bakedLayerSpec';
import { useIsLayerUploading } from '@/hooks/artwork/editor/useLayerUploadStatus';
import type { VectorPlaceholderTileKind } from '@/lib/artwork/placeholderTile';
import type { ArtworkVectorLayer } from '@makeit-pod/core/artwork/layers/vector/schema';
import toast from '@/components/system/Toast/Toast';
import { createLayerPropsComparator } from '@/components/artwork/editor/layers/shared/createLayerPropsComparator';
import type { CanvasItemProps } from '@/components/artwork/editor/layers/shared/types';

const MIN_VECTOR_SIZE = 20;

/** The vector as the render server draws it: baked at the display box, painted into Konva. */
function BakedVector({
  layer,
  width,
  height,
}: {
  layer: ArtworkVectorLayer;
  width: number;
  height: number;
}) {
  const { content, status } = useBakedMediaContent(layer, bakeVectorLayer, { width, height });

  const failedSrcRef = useRef<string | null>(null);
  useEffect(() => {
    if (status !== 'failed' || !layer.src || failedSrcRef.current === layer.src) return;
    failedSrcRef.current = layer.src;
    toast.danger('Could not display this vector. The file may not be a valid SVG.');
  }, [status, layer.src]);

  return <BakedMediaNode content={content} status={status} width={width} height={height} />;
}

type ArtworkVectorCanvasItemProps = CanvasItemProps<ArtworkVectorLayer>;

export default memo(
  function ArtworkVectorCanvasItem({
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
    onContextMenu,
    zoom,
  }: ArtworkVectorCanvasItemProps): React.ReactElement {
    const isUploading = useIsLayerUploading(layer.id);

    const placeholderKind: VectorPlaceholderTileKind | null = layer.src
      ? null
      : layer.config?.placeholder
        ? 'add-vector'
        : layer.config?.dynamic
          ? 'link-library'
          : null;

    // A session-only source (preview after a failed upload) is never saved: bake it under an alias.
    const bakeable = useMemo(() => {
      if (!layer.src) return null;
      return isSessionOnlySrc(layer.src) ? { ...layer, src: sessionSourceAlias(layer.src) } : layer;
    }, [layer]);

    return (
      <ArtworkLayerFrame
        layoutId={layoutId}
        layer={layer}
        isSelected={isSelected}
        isMultiSelected={isMultiSelected}
        ancestorRotation={ancestorRotation}
        minSize={MIN_VECTOR_SIZE}
        onSelect={onSelect}
        onDragStart={onDragStart}
        onDragEndSelect={onDragEndSelect}
        onDragStateChange={onDragStateChange}
        onLayerDragMove={onLayerDragMove}
        onSnapDragMove={onSnapDragMove}
        onContextMenu={onContextMenu}
        zoom={zoom}
      >
        {({ width, height }) =>
          isUploading ? (
            <LayerShimmerAnchor width={width} height={height} />
          ) : bakeable ? (
            <BakedVector layer={bakeable} width={width} height={height} />
          ) : placeholderKind ? (
            <PlaceholderEmptyStateTile kind={placeholderKind} width={width} height={height} />
          ) : null
        }
      </ArtworkLayerFrame>
    );
  },
  createLayerPropsComparator([
    // The bake fits the file by its natural size.
    'naturalWidth',
    'naturalHeight',
    'colorMode',
    'fill.hex',
    'fill.alpha',
    'isMonochrome',
    'transform.flipX',
    'transform.flipY',
    'config.placeholder',
    'config.dynamic',
  ]),
);
