'use client';

import type React from 'react';
import { useMemo } from 'react';
import type { ArtworkPersonalizeMode } from '@/hooks/artwork/editor/useArtworkPersonalizeMode';
import { findLayerInLayout } from '@makeit-pod/core/artwork/queries/findLayerInLayouts';
import { isArtworkVectorLayer } from '@makeit-pod/core/artwork/layers/vector/schema';
import { isArtworkImageLayer } from '@makeit-pod/core/artwork/layers/image/schema';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import DynamicMediaBuyerPreview from './DynamicMediaBuyerPreview';
import PlaceholderMediaBuyerPreview from './PlaceholderMediaBuyerPreview';
import { useBuyerPreviewPlacement } from './useBuyerPreviewPlacement';
import { artworkLayerSet } from '@/lib/artwork/layerSet';

export default function MediaBuyerPreviewPanel({
  mode,
}: {
  mode: ArtworkPersonalizeMode;
}): React.ReactElement | null {
  const layout = useArtworkEditorStore(
    (s) => s.layoutItems.find((item) => item.id === mode.layoutId) ?? null,
  );
  const layer = useMemo(
    () =>
      layout ? findLayerInLayout(artworkLayerSet, [layout], mode.layoutId, mode.layerId) : null,
    [layout, mode.layoutId, mode.layerId],
  );
  const { frameRef, onPointerDown } = useBuyerPreviewPlacement(mode.layoutId);
  if (!layout || !layer || !(isArtworkImageLayer(layer) || isArtworkVectorLayer(layer))) {
    return null;
  }
  const previewKey = `${layer.id}:${layer.config?.allowUpload !== false}`;

  return (
    <div
      ref={frameRef}
      data-buyer-preview
      className='group/preview absolute top-0 left-0 z-10 origin-top-left cursor-grab touch-none select-none data-dragging:cursor-grabbing'
      onPointerDown={onPointerDown}
      onClick={(event) => event.stopPropagation()}
    >
      {mode.mediaKind === 'dynamic-image' || mode.mediaKind === 'dynamic-vector' ? (
        <DynamicMediaBuyerPreview
          key={previewKey}
          layout={layout}
          layer={layer}
          assetType={mode.mediaKind === 'dynamic-vector' ? 'vector' : 'clipart'}
        />
      ) : (
        <PlaceholderMediaBuyerPreview key={previewKey} layout={layout} layer={layer} />
      )}
    </div>
  );
}
