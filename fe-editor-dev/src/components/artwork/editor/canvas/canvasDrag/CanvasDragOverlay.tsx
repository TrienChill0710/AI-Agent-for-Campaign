'use client';

import type React from 'react';
import { createPortal } from 'react-dom';
import DropDot from '@/assets/icons/artwork/drop-dot.svg';

interface CanvasDragOverlayProps {
  x: number;
  y: number;
  overLayout: boolean;
  showDropDot?: boolean;
  children: React.ReactNode;
}

export default function CanvasDragOverlay({
  x,
  y,
  overLayout,
  showDropDot = true,
  children,
}: CanvasDragOverlayProps): React.ReactElement | null {
  if (typeof document === 'undefined') return null;

  return createPortal(
    <div
      className='fixed inset-0 z-2000'
      style={{ cursor: overLayout ? 'grabbing' : 'not-allowed' }}
    >
      <div
        className='pointer-events-none absolute -translate-x-1/2 -translate-y-1/2'
        style={{ left: x, top: y }}
      >
        {children}
      </div>
      {overLayout && showDropDot && (
        <DropDot
          className='pointer-events-none absolute -translate-x-1/2 -translate-y-1/2'
          style={{ left: x, top: y }}
        />
      )}
    </div>,
    document.body,
  );
}
