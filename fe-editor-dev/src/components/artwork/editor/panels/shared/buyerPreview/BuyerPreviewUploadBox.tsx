'use client';

import type React from 'react';
import { useRef } from 'react';
import NextImage from 'next/image';
import { Trash } from 'lucide-react';
import Button from '@/components/system/Button/Button';
import IconButton from '@/components/system/IconButton/IconButton';

const BOX_CLASS =
  'rounded-lg border border-dashed border-(--border-neutral-medium) bg-(--background-common-surface)';
const FILLED_BOX_CLASS = `relative flex h-16 items-center justify-center overflow-hidden p-3 ${BOX_CLASS}`;
const ENABLED_CLASS = 'transition-colors hover:border-(--border-neutral-medium-hover)';
const DISABLED_CLASS = 'cursor-not-allowed opacity-50';

export default function BuyerPreviewUploadBox({
  label,
  src,
  accept,
  icon,
  emptyLabel,
  replaceLabel,
  isDisabled = false,
  onFile,
  onRemove,
}: {
  label: string;
  src: string | null;
  accept: string;
  icon: React.ReactNode;
  emptyLabel: string;
  replaceLabel: string;
  isDisabled?: boolean;
  onFile: (file: File) => void;
  onRemove: () => void;
}): React.ReactElement {
  const inputRef = useRef<HTMLInputElement>(null);
  const blurActive = () => {
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  };
  const preview = src ? (
    <span className='relative block size-full overflow-hidden rounded-lg'>
      <NextImage src={src} alt='' fill sizes='260px' unoptimized className='object-contain' />
    </span>
  ) : null;
  const openPicker = () => {
    if (isDisabled) return;
    blurActive();
    inputRef.current?.click();
  };
  const remove = () => {
    if (isDisabled) return;
    blurActive();
    onRemove();
  };

  return (
    <div className='flex flex-col gap-2'>
      <span className='t12-medium text-(--content-neutral-medium)'>{label}</span>
      <input
        ref={inputRef}
        type='file'
        accept={accept}
        disabled={isDisabled}
        className='sr-only'
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = '';
          if (file && !isDisabled) onFile(file);
        }}
      />
      {src ? (
        isDisabled ? (
          <fieldset
            aria-label={label}
            disabled
            className={`${FILLED_BOX_CLASS} min-w-0 ${DISABLED_CLASS}`}
          >
            {preview}
          </fieldset>
        ) : (
          <div className={`group ${FILLED_BOX_CLASS} ${ENABLED_CLASS}`}>
            {preview}
            <div className='absolute inset-0 flex items-center justify-center gap-3 bg-black/20 opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100'>
              <Button
                variant='outline'
                color='neutral'
                size='small'
                className='bg-(--background-common-surface)!'
                onPress={openPicker}
              >
                {replaceLabel}
              </Button>
              <IconButton
                size='24'
                icon={<Trash size={16} className='text-(--content-neutral-strong)' />}
                aria-label='Remove'
                className='rounded-lg! bg-(--background-neutral-light)!'
                onPress={remove}
              />
            </div>
          </div>
        )
      ) : (
        <button
          type='button'
          disabled={isDisabled}
          onClick={openPicker}
          className={`flex w-full items-center justify-center gap-2 px-4 py-6 ${BOX_CLASS} ${isDisabled ? DISABLED_CLASS : `cursor-pointer ${ENABLED_CLASS}`}`}
        >
          {icon}
          <span className='flex gap-1'>
            <span className='t12-medium text-(--content-neutral-strong)'>{emptyLabel}</span>
            <span className='t12-regular text-(--content-neutral-light)'>(0/1)</span>
          </span>
        </button>
      )}
    </div>
  );
}
