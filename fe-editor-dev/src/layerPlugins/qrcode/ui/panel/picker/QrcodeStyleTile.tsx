'use client';

import type React from 'react';
import { useMemo } from 'react';
import { toSvgPathData } from '@makeit-pod/core/artwork/engines/path/serialize';
import {
  innerCornerPath,
  outerCornerPath,
} from '@makeit-pod/core/artwork/layers/qrcode/engine/qr-corner-paths';
import { buildDotPaths } from '@makeit-pod/core/artwork/layers/qrcode/engine/qr-dot-paths';
import {
  FinderPosition,
  type QrCornerDotStyle,
  type QrCornerStyle,
  type QrDotStyle,
} from '@makeit-pod/core/artwork/layers/qrcode/engine/qrcode.enum';

/** Which part of the code a style tile shows; matches the `QrcodeConfig` style keys. */
export type QrcodeStyleGroup = 'dots' | 'outerCorner' | 'innerCorner';

const VIEW = 100;
// The 6×6 module sample of the design's "QR Pattern" tiles: dense enough that joined
// styles (rounded, organic, capsules) show their joins.
const DOT_SAMPLE = ['110101', '101100', '010111', '111011', '101101', '111011'];
const isSampleDot = (col: number, row: number) => DOT_SAMPLE[row]?.[col] === '1';

function tilePathData(group: QrcodeStyleGroup, style: string): string {
  if (group === 'dots') {
    return toSvgPathData(buildDotPaths(6, isSampleDot, style as QrDotStyle, VIEW / 6, 0), 2);
  }
  if (group === 'outerCorner') {
    const m = VIEW / 7;
    return toSvgPathData(
      outerCornerPath(style as QrCornerStyle, FinderPosition.TOP_LEFT, 0, 0, m),
      2,
    );
  }
  // The 3×3 centre sits 2 modules into its finder; shift the finder so the centre fills the tile.
  const m = VIEW / 3;
  return toSvgPathData(
    innerCornerPath(style as QrCornerDotStyle, FinderPosition.TOP_LEFT, -2 * m, -2 * m, m),
    2,
  );
}

/** Picker thumbnail drawn with the engine's own paths, so it always matches the output. */
export default function QrcodeStyleTile({
  group,
  style,
}: {
  group: QrcodeStyleGroup;
  style: string;
}): React.ReactElement {
  const d = useMemo(() => tilePathData(group, style), [group, style]);
  return (
    <svg
      viewBox={`0 0 ${VIEW} ${VIEW}`}
      className='size-full text-(--content-neutral-strong)'
      aria-hidden='true'
    >
      <path d={d} fill='currentColor' fillRule={group === 'outerCorner' ? 'evenodd' : undefined} />
    </svg>
  );
}
