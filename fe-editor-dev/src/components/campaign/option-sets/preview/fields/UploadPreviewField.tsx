'use client';

import { ImageUp } from 'lucide-react';
import Image from 'next/image';
import { type ChangeEvent, useRef } from 'react';
import { Button as RACButton } from 'react-aria-components';
import { OPTION_UPLOAD_CTA } from '@makeit-pod/core/personalization/options/defaults';
import { PREVIEW_UPLOAD_LIMIT } from '@/constants/campaign.constants';
import { ACCEPTED_IMAGE_INPUT } from '@/constants/format.constant';
import type { PreviewFieldProps } from '../types';

const ACCEPTED_VECTOR_INPUT = 'image/svg+xml,.svg,.ai,.eps,.pdf';

const BOX_CLASS =
  'relative flex w-full items-center justify-center rounded-lg border border-(--border-neutral-medium) border-dashed bg-(--background-common-surface)';

export default function UploadPreviewField({ option, value, onChange }: PreviewFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const count = value.upload ? 1 : 0;

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) onChange({ upload: URL.createObjectURL(file) });
    event.target.value = '';
  };

  const openFilePicker = () => inputRef.current?.click();

  const fileInput = (
    <input
      ref={inputRef}
      type='file'
      accept={option.type === 'vector_upload' ? ACCEPTED_VECTOR_INPUT : ACCEPTED_IMAGE_INPUT}
      className='hidden'
      onChange={handleChange}
    />
  );

  if (value.upload) {
    return (
      <div className={`group ${BOX_CLASS} h-16 overflow-hidden p-1`}>
        <div className='relative h-full w-full overflow-hidden radius-10'>
          <Image
            src={value.upload}
            alt={`${option.label} upload`}
            fill
            unoptimized
            sizes='470px'
            className='object-contain'
          />
        </div>
        <div className='-inset-px absolute flex items-center justify-center bg-black/20 opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100'>
          <RACButton
            className='cursor-pointer rounded-lg bg-(--background-neutral-strong) px-3 py-2 text-(--content-others-inverse) transition-colors t12-bold hover:bg-(--background-neutral-strong-hover)'
            onPress={openFilePicker}
          >
            Replace image
          </RACButton>
        </div>
        {fileInput}
      </div>
    );
  }

  return (
    <button
      type='button'
      onClick={openFilePicker}
      className={`${BOX_CLASS} cursor-pointer gap-2 px-4 py-6 transition-colors hover:bg-(--background-neutral-light)`}
    >
      <ImageUp size={16} className='shrink-0 text-(--content-neutral-strong)' aria-hidden='true' />
      <span className='flex gap-1 whitespace-nowrap'>
        <span className='text-(--content-neutral-strong) t12-medium'>
          {option.settings.buttonCta || OPTION_UPLOAD_CTA[option.type]}
        </span>
        <span className='text-(--content-neutral-light) t12-regular'>
          ({count}/{PREVIEW_UPLOAD_LIMIT})
        </span>
      </span>
      {fileInput}
    </button>
  );
}
