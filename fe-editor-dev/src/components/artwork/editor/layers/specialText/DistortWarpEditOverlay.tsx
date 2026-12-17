'use client';

import type React from 'react';
import { useMemo } from 'react';
import { Group } from 'react-konva';
import { DistortWarpCanvas } from './DistortWarpCanvas';
import { useWarpTextDistort } from '@/hooks/artwork/editor/warpText/useDistortWarp';
import type { ArtworkTextAlign } from '@makeit-pod/core/artwork/engines/text/types';
import type { ArtworkTextDistortWarpPayload } from '@makeit-pod/core/artwork/layers/text/warp/engine/types';
import { getDistortPointsWidth } from '@makeit-pod/core/artwork/layers/text/warp/engine/distort/distortEnvelope';

type DistortWarpEditOverlayProps = {
  layoutId: string;
  layerId: string;
  payload: ArtworkTextDistortWarpPayload;
  text: string;
  fontSize: number;
  fontFamily: string;
  fill: string;
  letterSpacing: number;
  alignment: ArtworkTextAlign;
  frameWidth: number;
  frameHeight: number;
  padLeft: number;
  padRight: number;
  padTop: number;
  padBottom: number;
  boundsX: number;
  boundsY: number;
  flipX?: boolean;
  flipY?: boolean;
  zoom?: number;
  /** Fired after a handle-drag commit lands in the store, so the parent can sync bounds. */
  onDistortPointsCommitted?: () => void;
};

/** Renders the distort warp text image (board layer). Knot handles + outline
 * live in the `artwork-warp-handles` layer via `DistortWarpHandlesOverlay`. */
export default function DistortWarpEditOverlay({
  payload,
  text,
  fontSize,
  fontFamily,
  fill,
  letterSpacing,
  alignment,
  padLeft,
  padTop,
  boundsX,
  boundsY,
  frameWidth,
  frameHeight,
  flipX = false,
  flipY = false,
  zoom,
}: DistortWarpEditOverlayProps): React.ReactElement {
  const activePoints = payload;

  const contentWidth = getDistortPointsWidth(activePoints);
  const envelope = useMemo(() => ({ cx: 0, cy: 0, width: contentWidth }), [contentWidth]);

  const distortWarp = useWarpTextDistort({
    text,
    envelope,
    fontSize,
    fontFamily,
    letterSpacing,
    alignment,
    distortPoints: activePoints,
  });

  return (
    <Group
      x={frameWidth / 2}
      y={frameHeight / 2}
      offsetX={frameWidth / 2}
      offsetY={frameHeight / 2}
      scaleX={flipX ? -1 : 1}
      scaleY={flipY ? -1 : 1}
    >
      <Group x={padLeft - boundsX} y={padTop - boundsY}>
        <DistortWarpCanvas
          text={text}
          characters={distortWarp.characters}
          charWidths={distortWarp.charWidths}
          fontSize={fontSize}
          fontFamily={fontFamily}
          fill={fill}
          letterSpacing={letterSpacing}
          alignment={alignment}
          curves={null}
          boundingBox={distortWarp.boundingBox}
          renderOffset={distortWarp.renderOffset}
          distortPoints={activePoints}
          zoom={zoom}
        />
      </Group>
    </Group>
  );
}
