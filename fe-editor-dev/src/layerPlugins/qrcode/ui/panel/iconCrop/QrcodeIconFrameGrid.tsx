'use client';

import type React from 'react';
import { QrIconFrame } from '@makeit-pod/core/artwork/layers/qrcode/engine/qrcode.enum';
import type { QrIconCrop } from '@makeit-pod/core/artwork/layers/qrcode/engine/types';
import QrcodeIconFrameGlyph from './QrcodeIconFrameGlyph';
import { QR_ICON_FRAME_OPTIONS } from './qrcodeIconFrameOptions';

function FrameOption({
  label,
  frame,
  selected,
  onSelect,
}: {
  label: string;
  frame: Pick<QrIconCrop, 'frame' | 'path'>;
  selected: boolean;
  onSelect: () => void;
}): React.ReactElement {
  return (
    <button
      type='button'
      aria-pressed={selected}
      onClick={onSelect}
      className={`t12-medium flex h-10 cursor-pointer items-center gap-2 rounded-lg px-2 text-left text-(--content-neutral-strong) transition-colors hover:bg-(--background-neutral-light) ${
        selected ? 'bg-(--background-neutral-light)' : ''
      }`}
    >
      <QrcodeIconFrameGlyph frame={frame} />
      <span className='truncate'>{label}</span>
    </button>
  );
}

/**
 * "Select frame" list: the design's frames, plus the seller's own outline first once an
 * SVG has been uploaded (`customPath`).
 */
export default function QrcodeIconFrameGrid({
  crop,
  customPath,
  onSelect,
}: {
  crop: QrIconCrop;
  customPath: string | null;
  onSelect: (frame: Pick<QrIconCrop, 'frame' | 'path'>) => void;
}): React.ReactElement {
  return (
    <div className='grid grid-cols-3 gap-x-4 gap-y-6'>
      {customPath ? (
        <FrameOption
          label='Custom'
          frame={{ frame: QrIconFrame.CUSTOM, path: customPath }}
          selected={crop.frame === QrIconFrame.CUSTOM}
          onSelect={() => onSelect({ frame: QrIconFrame.CUSTOM, path: customPath })}
        />
      ) : null}
      {QR_ICON_FRAME_OPTIONS.map((option) => (
        <FrameOption
          key={option.value}
          label={option.label}
          frame={{ frame: option.value }}
          selected={crop.frame === option.value}
          onSelect={() => onSelect({ frame: option.value })}
        />
      ))}
    </div>
  );
}
