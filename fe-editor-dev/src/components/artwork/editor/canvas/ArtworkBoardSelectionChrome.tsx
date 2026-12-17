'use client';

import { memo } from 'react';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { nonScaleFillStyle } from '@/components/artwork/editor/chrome/canvasUtils';

const HANDLE_POSITIONS = ['left-1 top-1', 'right-1 top-1', 'bottom-1 left-1', 'bottom-1 right-1'];

const ArtworkBoardSelectionChrome = memo(function ArtworkBoardSelectionChrome({
  board,
  zoom,
}: {
  board: ArtworkLayoutItem;
  zoom: number;
}) {
  return (
    <div
      className='pointer-events-none absolute'
      style={{ left: 64, top: 64, width: board.width, height: board.height }}
    >
      <div
        className='absolute left-0 top-0 border border-(--content-info-default)'
        style={nonScaleFillStyle(zoom)}
      />
      {HANDLE_POSITIONS.map((pos) => (
        <div
          key={pos}
          className={`absolute ${pos} h-2.5 w-2.5 rounded-sm border border-(--content-info-default) bg-white opacity-0`}
        />
      ))}
    </div>
  );
});

ArtworkBoardSelectionChrome.displayName = 'ArtworkBoardSelectionChrome';

export default ArtworkBoardSelectionChrome;
