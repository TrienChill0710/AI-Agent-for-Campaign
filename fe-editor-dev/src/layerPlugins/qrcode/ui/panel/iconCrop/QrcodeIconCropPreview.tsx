'use client';

import type React from 'react';
import { useId, useMemo, useRef } from 'react';
import { toSvgPathData } from '@makeit-pod/core/artwork/engines/path/serialize';
import {
  clampCropOffset,
  croppedImageRect,
} from '@makeit-pod/core/artwork/layers/qrcode/engine/qr-icon-crop-layout';
import { iconFrameUnitPath } from '@makeit-pod/core/artwork/layers/qrcode/engine/qr-icon-frames';
import { placeUnitPath } from '@makeit-pod/core/artwork/layers/qrcode/engine/qr-path-primitives';
import type { QrIconCrop } from '@makeit-pod/core/artwork/layers/qrcode/engine/types';

const VIEW = 100;
/** Arrow-key nudge, in frame sides. */
const KEY_STEP = 0.02;

export interface CropImage {
  src: string;
  naturalWidth: number;
  naturalHeight: number;
}

/**
 * The image cut to its frame, drawn with the same layout the baker uses. Dragging (or the
 * arrow keys) moves the image inside the frame.
 */
export default function QrcodeIconCropPreview({
  image,
  crop,
  onOffsetChange,
}: {
  image: CropImage;
  crop: QrIconCrop;
  onOffsetChange: (offset: { offsetX: number; offsetY: number }) => void;
}): React.ReactElement {
  const clipId = useId();
  const drag = useRef<{ x: number; y: number; offsetX: number; offsetY: number } | null>(null);
  const frameD = useMemo(
    () => toSvgPathData(placeUnitPath(iconFrameUnitPath(crop), 0, 0, VIEW), 2),
    [crop],
  );
  const rect = croppedImageRect(
    crop,
    { x: 0, y: 0, size: VIEW },
    image.naturalWidth,
    image.naturalHeight,
  );

  const move = (offsetX: number, offsetY: number) =>
    onOffsetChange(
      clampCropOffset({ ...crop, offsetX, offsetY }, image.naturalWidth, image.naturalHeight),
    );

  const onPointerDown = (event: React.PointerEvent<HTMLButtonElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = {
      x: event.clientX,
      y: event.clientY,
      offsetX: crop.offsetX,
      offsetY: crop.offsetY,
    };
  };
  const onPointerMove = (event: React.PointerEvent<HTMLButtonElement>) => {
    const start = drag.current;
    if (!start) return;
    // A move with no button held means the release was missed (capture lost): stop dragging.
    if (event.buttons === 0) {
      drag.current = null;
      return;
    }
    const side = event.currentTarget.getBoundingClientRect().width || 1;
    move(
      start.offsetX + (event.clientX - start.x) / side,
      start.offsetY + (event.clientY - start.y) / side,
    );
  };
  const onKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    const delta = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[
      event.key
    ];
    if (!delta) return;
    event.preventDefault();
    move(crop.offsetX + delta[0] * KEY_STEP, crop.offsetY + delta[1] * KEY_STEP);
  };

  const endDrag = () => {
    drag.current = null;
  };

  // A button so the drag surface is focusable and takes the arrow keys.
  return (
    <button
      type='button'
      aria-label='Move the image inside the frame (drag, or use the arrow keys)'
      className='size-full cursor-grab touch-none rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-(--border-primary-default) active:cursor-grabbing'
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onLostPointerCapture={endDrag}
      onKeyDown={onKeyDown}
    >
      <svg viewBox={`0 0 ${VIEW} ${VIEW}`} aria-hidden='true' className='size-full'>
        <defs>
          <clipPath id={clipId}>
            <path d={frameD} />
          </clipPath>
        </defs>
        {/* The frame on the code's white, so a transparent image still shows its outline. */}
        <path d={frameD} className='fill-(--background-common-surface)' />
        <image
          href={image.src}
          x={rect.x}
          y={rect.y}
          width={rect.width}
          height={rect.height}
          preserveAspectRatio='none'
          clipPath={`url(#${clipId})`}
        />
      </svg>
    </button>
  );
}
