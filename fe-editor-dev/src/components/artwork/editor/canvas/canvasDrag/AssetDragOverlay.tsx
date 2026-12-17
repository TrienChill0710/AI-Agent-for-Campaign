'use client';

import type React from 'react';
import Image from 'next/image';
import type { AssetPresetDragStore } from '@/hooks/artwork/editor/useArtworkPlaceAssetPreset';
import { useCanvasDragState } from '@/hooks/artwork/editor/useCanvasDragPlacement';
import CanvasDragOverlay from '@/components/artwork/editor/canvas/canvasDrag/CanvasDragOverlay';

const FALLBACK_PREVIEW_SIZE = 96;

interface AssetDragOverlayProps {
  store: AssetPresetDragStore<{ src: string; name: string }>;
}

export default function AssetDragOverlay({
  store,
}: AssetDragOverlayProps): React.ReactElement | null {
  const drag = useCanvasDragState(store);
  if (!drag) return null;

  return (
    <CanvasDragOverlay
      x={drag.clientX}
      y={drag.clientY}
      overLayout={!!drag.target}
      showDropDot={false}
    >
      {drag.target ? null : (
        <div
          className='relative'
          style={{
            width: drag.previewSize?.width ?? FALLBACK_PREVIEW_SIZE,
            height: drag.previewSize?.height ?? FALLBACK_PREVIEW_SIZE,
          }}
        >
          <Image
            src={drag.item.src}
            alt={drag.item.name}
            fill
            sizes='100vw'
            unoptimized
            crossOrigin='anonymous'
            draggable={false}
            className='object-contain'
          />
        </div>
      )}
    </CanvasDragOverlay>
  );
}
