'use client';

import type React from 'react';
import Image from 'next/image';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import type { CanvasDropTarget } from '@/hooks/artwork/editor/useCanvasDragPlacement';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import { nonScaleFillStyle } from '@/components/artwork/editor/chrome/canvasUtils';

interface CanvasDropGuideProps {
  board: ArtworkLayoutItem;
  target: CanvasDropTarget;
  previewSrc?: string;
}

export default function CanvasDropGuide({
  board,
  target,
  previewSrc,
}: CanvasDropGuideProps): React.ReactElement {
  const zoom = useArtworkEditorStore((s) => s.camera.zoom);
  const screenBox = nonScaleFillStyle(zoom);

  const pointX = board.xCoordinate + target.localX;
  const pointY = board.yCoordinate + target.localY;
  const hitLayer = target.layer;
  const placement = target.placement;

  return (
    <div className='pointer-events-none absolute inset-0 z-999'>
      <div
        className='absolute'
        style={{
          left: board.xCoordinate,
          top: board.yCoordinate,
          width: board.width,
          height: board.height,
        }}
      >
        <div
          className='absolute left-0 top-0 border border-(--content-info-default)'
          style={screenBox}
        />
      </div>
      {hitLayer ? (
        <div
          className='absolute'
          style={{
            left: board.xCoordinate + hitLayer.x,
            top: board.yCoordinate + hitLayer.y,
            width: hitLayer.width,
            height: hitLayer.height,
            transform: hitLayer.rotation ? `rotate(${hitLayer.rotation}deg)` : undefined,
          }}
        >
          {previewSrc ? (
            <Image
              src={previewSrc}
              alt=''
              fill
              sizes='100vw'
              unoptimized
              crossOrigin='anonymous'
              draggable={false}
              className='object-contain'
            />
          ) : null}
        </div>
      ) : placement ? (
        <div
          className='absolute'
          style={{
            left: board.xCoordinate + placement.x,
            top: board.yCoordinate + placement.y,
            width: placement.width,
            height: placement.height,
          }}
        >
          {previewSrc ? (
            <Image
              src={previewSrc}
              alt=''
              fill
              sizes='100vw'
              unoptimized
              crossOrigin='anonymous'
              draggable={false}
              className='object-contain'
            />
          ) : (
            <div
              className='absolute left-0 top-0 rounded-sm border border-dashed border-(--content-info-default) bg-(--content-info-default)/5'
              style={screenBox}
            />
          )}
        </div>
      ) : (
        <>
          <div
            className='absolute'
            style={{ left: pointX, top: board.yCoordinate, height: board.height }}
          >
            <div
              className='absolute left-0 top-0 bg-(--content-danger-default)'
              style={{ ...screenBox, width: 1 }}
            />
          </div>
          <div
            className='absolute'
            style={{ left: board.xCoordinate, top: pointY, width: board.width }}
          >
            <div
              className='absolute left-0 top-0 bg-(--content-danger-default)'
              style={{ ...screenBox, height: 1 }}
            />
          </div>
        </>
      )}
    </div>
  );
}
