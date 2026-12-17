'use client';

import type React from 'react';
import type { ArtworkStarMapLayer } from '@makeit-pod/core/artwork/layers/starmap/schema';
import StarMapPreviewImage from './StarMapPreviewImage';

/** The design's Layer switcher picture: the star map itself, 14 px with 8 px corners. */
const SWITCHER_ICON_SIZE = 14;

export default function StarMapSwitcherIcon({
  layer,
}: {
  layer: ArtworkStarMapLayer;
}): React.ReactElement {
  return (
    <span className='flex size-3.5 shrink-0 overflow-hidden rounded-lg'>
      <StarMapPreviewImage layer={layer} size={SWITCHER_ICON_SIZE} />
    </span>
  );
}
