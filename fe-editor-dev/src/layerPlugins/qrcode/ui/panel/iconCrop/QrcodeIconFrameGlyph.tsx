'use client';

import type React from 'react';
import { useMemo } from 'react';
import { toSvgPathData } from '@makeit-pod/core/artwork/engines/path/serialize';
import { iconFrameUnitPath } from '@makeit-pod/core/artwork/layers/qrcode/engine/qr-icon-frames';
import type { QrIconCrop } from '@makeit-pod/core/artwork/layers/qrcode/engine/types';

/** A frame outline as a small filled glyph (the frame list, the custom tile). */
export default function QrcodeIconFrameGlyph({
  frame,
  size = 20,
}: {
  frame: Pick<QrIconCrop, 'frame' | 'path'>;
  size?: number;
}): React.ReactElement {
  const d = useMemo(() => toSvgPathData(iconFrameUnitPath(frame), 4), [frame]);
  return (
    <svg width={size} height={size} viewBox='0 0 1 1' aria-hidden='true' className='shrink-0'>
      <path d={d} fill='currentColor' />
    </svg>
  );
}
