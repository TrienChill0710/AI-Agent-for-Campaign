'use client';

import type React from 'react';
import { useRef, useState } from 'react';
import { SliderInputField } from '@/components/artwork/editor/panels/shared/SliderInputField';
import Button from '@/components/system/Button/Button';
import Dialog from '@/components/system/Dialog/Dialog';
import toast from '@/components/system/Toast/Toast';
import {
  clampCropOffset,
  clampCropScale,
  MAX_QR_ICON_SCALE,
  minCropScale,
} from '@makeit-pod/core/artwork/layers/qrcode/engine/qr-icon-crop-layout';
import { QrIconFrame } from '@makeit-pod/core/artwork/layers/qrcode/engine/qrcode.enum';
import type { QrIconCrop } from '@makeit-pod/core/artwork/layers/qrcode/engine/types';
import { createQrIconCrop } from '@makeit-pod/core/artwork/layers/qrcode/icons';
import { parseSvgFrameOutline, SvgFrameError } from './parseSvgFrameOutline';
import QrcodeIconCropPreview, { type CropImage } from './QrcodeIconCropPreview';
import QrcodeIconFrameGrid from './QrcodeIconFrameGrid';

/** SVG files only: a frame is an outline, read from the file's shapes. */
const SVG_ACCEPT = '.svg,image/svg+xml';
const MAX_SVG_BYTES = 1024 * 1024;

/** A new crop shows the whole image in a square frame: what the icon looked like uncut. */
export function defaultQrIconCrop(image: CropImage): QrIconCrop {
  return {
    frame: QrIconFrame.SQUARE,
    scale: minCropScale(image.naturalWidth, image.naturalHeight),
    offsetX: 0,
    offsetY: 0,
  };
}

/**
 * "Edit Icon" dialog: cut an image icon to a frame (the design's 27, or an uploaded SVG
 * outline), zoom it and drag it into place. Nothing changes until Save. Mount it only while
 * open: its draft is initialised from `initialCrop` on mount.
 */
export default function QrcodeIconCropDialog({
  isOpen,
  image,
  initialCrop,
  onCancel,
  onSave,
}: {
  isOpen: boolean;
  image: CropImage;
  initialCrop: QrIconCrop | undefined;
  onCancel: () => void;
  onSave: (crop: QrIconCrop) => void;
}): React.ReactElement {
  // Mounted per opening (see the caller), so each opening starts from the saved crop.
  const [crop, setCrop] = useState<QrIconCrop>(() => {
    if (!initialCrop) return defaultQrIconCrop(image);
    // A stored scale may sit below this image's floor (normalize keeps only a sane range).
    const scale = clampCropScale(initialCrop.scale, image.naturalWidth, image.naturalHeight);
    const offset = clampCropOffset(
      { ...initialCrop, scale },
      image.naturalWidth,
      image.naturalHeight,
    );
    return { ...initialCrop, scale, ...offset };
  });
  const [customPath, setCustomPath] = useState<string | null>(initialCrop?.path ?? null);
  const fileRef = useRef<HTMLInputElement>(null);

  const minScale = minCropScale(image.naturalWidth, image.naturalHeight);
  const toPercent = (scale: number) =>
    Math.round(((scale - minScale) / (MAX_QR_ICON_SCALE - minScale)) * 100);
  const setScalePercent = (percent: number) =>
    setCrop((current) => {
      const scale = minScale + ((MAX_QR_ICON_SCALE - minScale) * percent) / 100;
      const offset = clampCropOffset(
        { ...current, scale },
        image.naturalWidth,
        image.naturalHeight,
      );
      return { ...current, scale, ...offset };
    });

  const uploadSvg = async (file: File) => {
    if (file.size > MAX_SVG_BYTES) {
      toast.danger('This SVG is too large', 'Use an SVG file under 1MB.');
      return;
    }
    try {
      const path = parseSvgFrameOutline(await file.text());
      setCustomPath(path);
      setCrop((current) => ({ ...current, frame: QrIconFrame.CUSTOM, path }));
    } catch (error) {
      const message =
        error instanceof SvgFrameError ? error.message : 'This SVG could not be read.';
      toast.danger('Could not use this SVG as a frame', message);
    }
  };

  return (
    <Dialog.Root
      isOpen={isOpen}
      onOpenChange={(open) => {
        if (!open) onCancel();
      }}
      width={759}
    >
      <Dialog.Content aria-label='Edit icon'>
        <div data-panel className='flex h-150'>
          <div className='flex w-103 shrink-0 flex-col gap-8 bg-(--background-neutral-light) px-8 pt-20 pb-8'>
            <div className='aspect-square w-full'>
              <QrcodeIconCropPreview
                image={image}
                crop={crop}
                onOffsetChange={(offset) => setCrop((current) => ({ ...current, ...offset }))}
              />
            </div>
            <SliderInputField
              label='Scale'
              value={toPercent(crop.scale)}
              onChange={setScalePercent}
              min={0}
              max={100}
              unit='%'
            />
          </div>
          <div className='flex min-w-0 flex-1 flex-col'>
            <div className='flex shrink-0 items-center justify-between gap-2 border-b border-(--border-neutral-light) px-4 py-6'>
              <span className='t12-medium text-(--content-neutral-strong)'>Select frame</span>
              <button
                type='button'
                onClick={() => fileRef.current?.click()}
                className='t12-medium cursor-pointer text-(--content-primary-default) hover:underline'
              >
                Upload SVG/Vector
              </button>
              <input
                ref={fileRef}
                type='file'
                accept={SVG_ACCEPT}
                className='hidden'
                aria-label='Upload an SVG frame'
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  event.target.value = '';
                  if (file) void uploadSvg(file);
                }}
              />
            </div>
            <div className='min-h-0 flex-1 overflow-y-auto px-2 py-3'>
              <QrcodeIconFrameGrid
                crop={crop}
                customPath={customPath}
                onSelect={(frame) =>
                  setCrop((current) => ({ ...current, frame: frame.frame, path: frame.path }))
                }
              />
            </div>
            <div className='flex shrink-0 justify-end gap-2.5 border-t border-(--border-neutral-light) px-4 py-4'>
              <Button variant='outline' color='neutral' size='medium' onPress={onCancel}>
                Cancel
              </Button>
              <Button
                variant='fill'
                color='primary'
                size='medium'
                onPress={() => onSave(createQrIconCrop(crop))}
              >
                Save
              </Button>
            </div>
          </div>
        </div>
      </Dialog.Content>
    </Dialog.Root>
  );
}
