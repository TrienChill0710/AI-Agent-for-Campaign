'use client';

import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import type React from 'react';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import { useBuyerPreviewPlacement } from './useBuyerPreviewPlacement';

interface BuyerPreviewFloatingFrameProps {
  layoutId: string | null;
  /** The preview card for the board the layer sits on. */
  children: (layout: ArtworkLayoutItem) => React.ReactNode;
}

/**
 * The draggable frame a plugin buyer preview floats in, beside its board (QR code, Word Search,
 * Word Cloud). Nothing renders until the board is known.
 */
export default function BuyerPreviewFloatingFrame({
  layoutId,
  children,
}: BuyerPreviewFloatingFrameProps): React.ReactElement | null {
  const layout = useArtworkEditorStore(
    (s) => s.layoutItems.find((item) => item.id === layoutId) ?? null,
  );
  const { frameRef, onPointerDown } = useBuyerPreviewPlacement(layoutId ?? '');
  if (!layout) return null;

  return (
    <div
      ref={frameRef}
      data-buyer-preview
      className='group/preview absolute top-0 left-0 z-10 origin-top-left cursor-grab touch-none select-none data-dragging:cursor-grabbing'
      onPointerDown={onPointerDown}
      onClick={(event) => event.stopPropagation()}
    >
      {children(layout)}
    </div>
  );
}
