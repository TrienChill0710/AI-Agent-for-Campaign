'use client';

import type React from 'react';
import type { ObjectDragStore } from '@/hooks/artwork/editor/useArtworkPlaceObject';
import { useCanvasDragState } from '@/hooks/artwork/editor/useCanvasDragPlacement';
import CanvasDragOverlay from '@/components/artwork/editor/canvas/canvasDrag/CanvasDragOverlay';
import ObjectThumbnail from '@/components/artwork/editor/panels/presets/object/ObjectThumbnail';

interface ObjectDragOverlayProps {
  store: ObjectDragStore;
}

export default function ObjectDragOverlay({
  store,
}: ObjectDragOverlayProps): React.ReactElement | null {
  const drag = useCanvasDragState(store);
  if (!drag) return null;

  return (
    <CanvasDragOverlay x={drag.clientX} y={drag.clientY} overLayout={!!drag.target}>
      <div
        className='flex items-center justify-center rounded-2xl bg-white p-3 shadow-lg'
        style={{ width: 104, height: 104 }}
      >
        <ObjectThumbnail
          seed={drag.item.thumbnailSeed}
          src={drag.item.thumbnailUrl}
          className='h-full w-full'
        />
      </div>
    </CanvasDragOverlay>
  );
}
