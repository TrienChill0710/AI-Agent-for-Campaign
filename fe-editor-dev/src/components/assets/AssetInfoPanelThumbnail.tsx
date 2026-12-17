'use client';

import FontSample, { isFontUrl } from '@/components/assets/FontSample';
import { Pencil, X } from 'lucide-react';
import Image from 'next/image';
import { type ComponentProps, type ReactNode, useState } from 'react';
import { Button as RACButton } from 'react-aria-components';
import { TRANSPARENT_BACKDROP } from '@/components/assets/AssetThumbnail';
import ChangeThumbnailModal, {
  type ThumbnailCrop,
  type ThumbnailFileRule,
  type ThumbnailPicker,
  type ThumbnailValue,
} from '@/components/library/ChangeThumbnailModal';
import IconButton from '@/components/system/IconButton/IconButton';

interface AssetInfoPanelThumbnailProps {
  thumbnail?: string;
  thumbnailSource?: string;
  preview?: ReactNode;
  previewFit?: 'inset' | 'fill';
  name: string;
  onClose?: () => void;
  onSaveThumbnail?: (value: ThumbnailValue) => unknown;
  isSavingThumbnail?: boolean;
  picker?: ThumbnailPicker;
  crop?: ThumbnailCrop;
  defaultColor?: ComponentProps<typeof ChangeThumbnailModal>['defaultColor'];
  imageBackdrop?: string;
  fileRule?: ThumbnailFileRule;
}

export default function AssetInfoPanelThumbnail({
  thumbnail,
  thumbnailSource,
  preview,
  previewFit = 'inset',
  name,
  onClose,
  onSaveThumbnail,
  isSavingThumbnail,
  picker,
  crop,
  defaultColor,
  imageBackdrop,
  fileRule,
}: AssetInfoPanelThumbnailProps) {
  const isEditable = Boolean(onSaveThumbnail);
  const [isThumbOpen, setIsThumbOpen] = useState(false);
  const [ratio, setRatio] = useState(1);

  return (
    <>
      <div className='-my-1 flex items-center justify-between gap-4'>
        <span className='t12-semibold text-(--content-neutral-strong)'>Thumbnail</span>
        {onClose && (
          <IconButton
            size='24'
            icon={<X size={16} />}
            aria-label='Close details'
            onPress={onClose}
          />
        )}
      </div>

      <div
        className={`group relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-2xl ${
          preview && previewFit === 'fill'
            ? 'bg-(--background-common-canvas)'
            : 'border border-(--border-neutral-light) p-3.75'
        }`}
      >
        {preview ? (
          <div className='relative h-full w-full'>{preview}</div>
        ) : thumbnail && isFontUrl(thumbnail) ? (
          <div className='relative h-full w-full'>
            <FontSample url={thumbnail} />
          </div>
        ) : thumbnail ? (
          <div
            className={`relative overflow-hidden rounded-2xl ${ratio < 1 ? 'h-full' : 'w-full'}`}
            style={{ aspectRatio: ratio }}
          >
            <Image
              src={thumbnail}
              alt=''
              fill
              sizes='220px'
              className='object-contain'
              onLoad={({ currentTarget }) =>
                setRatio(currentTarget.naturalWidth / currentTarget.naturalHeight || 1)
              }
            />
          </div>
        ) : (
          <span
            className='absolute inset-0'
            style={TRANSPARENT_BACKDROP}
            role='img'
            aria-label='No thumbnail'
          />
        )}

        <span className='pointer-events-none absolute inset-0 bg-(--color-black-alpha-100) opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100' />

        {isEditable && (
          <RACButton
            onPress={() => setIsThumbOpen(true)}
            aria-label='Edit thumbnail'
            className='absolute right-0.75 bottom-0.75 flex size-10 cursor-pointer items-center justify-center rounded-xl bg-(--background-common-surface) text-(--content-neutral-medium) opacity-0 transition-opacity outline-none group-hover:opacity-100 data-focus-visible:opacity-100 data-focus-visible:outline-2 data-focus-visible:outline-(--border-primary-default)'
          >
            <Pencil size={24} />
          </RACButton>
        )}
      </div>

      <ChangeThumbnailModal
        isOpen={isThumbOpen}
        onClose={() => setIsThumbOpen(false)}
        name={name}
        imageUrl={thumbnail ?? thumbnailSource}
        picker={picker}
        crop={crop}
        defaultColor={defaultColor}
        imageBackdrop={imageBackdrop}
        fileRule={fileRule}
        onSave={
          onSaveThumbnail &&
          (async (value) => {
            if ((await onSaveThumbnail(value)) !== false) setIsThumbOpen(false);
          })
        }
        isSaving={isSavingThumbnail}
      />
    </>
  );
}
