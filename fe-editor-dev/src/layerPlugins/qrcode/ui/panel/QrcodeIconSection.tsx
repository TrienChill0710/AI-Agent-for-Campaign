'use client';

import type React from 'react';
import { useRef, useState } from 'react';
import NextImage from 'next/image';
import { PanelSection, SectionToggleButton } from '@/components/artwork/editor/panels/shared';
import toast from '@/components/system/Toast/Toast';
import { canEncodeQrContent } from '@makeit-pod/core/artwork/layers/qrcode/engine/encode-qr-matrix';
import { hasCropSize } from '@makeit-pod/core/artwork/layers/qrcode/engine/qr-icon-crop-layout';
import {
  QrErrorCorrection,
  QrIconKind,
} from '@makeit-pod/core/artwork/layers/qrcode/engine/qrcode.enum';
import type { QrIcon } from '@makeit-pod/core/artwork/layers/qrcode/engine/types';
import { createDefaultQrIcon } from '@makeit-pod/core/artwork/layers/qrcode/icons';
import QrcodeIconCropDialog from './iconCrop/QrcodeIconCropDialog';
import QrcodeIconPicker from './iconPicker/QrcodeIconPicker';
import QrcodePresetIconGlyph from './QrcodePresetIconGlyph';
import TilePickerTrigger from '@/components/artwork/editor/panels/shared/tilePicker/TilePickerTrigger';
import { stopCanvasPointerDown } from '@/components/artwork/editor/panels/shared/stopCanvasPointerDown';
import { QR_PRESET_ICON_OPTIONS } from './qrcodeStyleOptions';

function iconName(icon: QrIcon): string {
  if (icon.kind !== QrIconKind.PRESET) return icon.name;
  return QR_PRESET_ICON_OPTIONS.find((option) => option.value === icon.preset)?.label ?? 'Icon';
}

/**
 * Centre icon. `+` adds the default star at once and opens "Choose icon"; `−` removes the
 * icon; the row reopens the picker. An image icon (upload or library vector) gets "Edit
 * Icon", which cuts it to a frame; a new upload opens it right away. The design has no tint
 * row: a stored `icon.color` still renders (see `bake.ts`) but is no longer edited here.
 */
export default function QrcodeIconSection({
  icon,
  content,
  onChange,
}: {
  icon: QrIcon | null;
  /** Encoded text: an icon forces error correction H, which holds less data. */
  content: string;
  onChange: (icon: QrIcon | null) => void;
}): React.ReactElement {
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [isCropOpen, setIsCropOpen] = useState(false);
  const fieldRef = useRef<HTMLButtonElement>(null);
  // Framing needs the image's natural size; an icon saved without it is drawn uncut.
  const imageIcon =
    icon && icon.kind !== QrIconKind.PRESET && hasCropSize(icon.naturalWidth, icon.naturalHeight)
      ? icon
      : null;

  const addIcon = () => {
    if (!canEncodeQrContent(content, QrErrorCorrection.H)) {
      toast.danger('This link is too long to add an icon', 'Shorten the link and try again.');
      return;
    }
    onChange(createDefaultQrIcon());
    setIsPickerOpen(true);
  };

  const removeIcon = () => {
    setIsPickerOpen(false);
    onChange(null);
  };

  return (
    <PanelSection
      title='Icon'
      expanded={icon !== null}
      action={
        <SectionToggleButton
          expanded={icon !== null}
          label={icon ? 'Remove icon' : 'Add icon'}
          onClick={icon ? removeIcon : addIcon}
        />
      }
    >
      {icon ? (
        <div className='flex flex-col gap-2' onPointerDown={stopCanvasPointerDown}>
          <TilePickerTrigger
            ref={fieldRef}
            ariaLabel='Choose icon'
            label={iconName(icon)}
            isOpen={isPickerOpen}
            onToggle={() => setIsPickerOpen((open) => !open)}
            startContent={
              icon.kind === QrIconKind.PRESET ? (
                <QrcodePresetIconGlyph preset={icon.preset} size={20} />
              ) : (
                <NextImage
                  src={icon.src}
                  alt=''
                  width={20}
                  height={20}
                  unoptimized
                  className='size-5 object-contain'
                />
              )
            }
          />
          {imageIcon ? (
            <button
              type='button'
              onClick={() => setIsCropOpen(true)}
              className='t12-semibold h-9 w-full cursor-pointer rounded-lg bg-(--background-neutral-light) text-(--content-neutral-strong) transition-colors hover:bg-(--background-neutral-medium)'
            >
              Edit Icon
            </button>
          ) : null}
          <QrcodeIconPicker
            isOpen={isPickerOpen}
            triggerRef={fieldRef}
            icon={icon}
            onChange={onChange}
            onClose={() => setIsPickerOpen(false)}
            // A fresh upload goes straight to framing it, as in the design.
            onUploaded={() => setIsCropOpen(true)}
          />
        </div>
      ) : null}
      {isCropOpen && imageIcon ? (
        <QrcodeIconCropDialog
          isOpen
          image={imageIcon}
          initialCrop={imageIcon.crop}
          onCancel={() => setIsCropOpen(false)}
          onSave={(crop) => {
            setIsCropOpen(false);
            onChange({ ...imageIcon, crop });
          }}
        />
      ) : null}
    </PanelSection>
  );
}
