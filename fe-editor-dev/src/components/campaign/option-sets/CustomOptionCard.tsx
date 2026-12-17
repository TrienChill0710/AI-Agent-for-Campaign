'use client';

import Image from 'next/image';
import { ChevronDown, Flower, ImageUp, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button as RACButton } from 'react-aria-components';
import type { OptionType } from '@makeit-pod/core/personalization/options/types';
import { OPTION_SWATCH_IMAGES } from '@makeit-pod/core/personalization/options/defaults';
import { OPTION_TYPE_LABELS } from '@/constants/campaign.constants';

const TEXT_SWATCH_VALUES = ['Boy', 'Girl', 'Kid', 'Baby'];

const fieldClass =
  'rounded-sm border-hairline bg-(--background-common-inverse) shadow-(--shadow-option-preview)';

const previewTextClass = 'font-medium text-(--content-neutral-light) t-legacy-10';

function UploadPreview({ Icon, label }: { Icon: LucideIcon; label: string }) {
  return (
    <div className='flex h-17 w-full flex-col items-center justify-end px-4'>
      <div className='rounded-sm border-hairline bg-(--background-common-inverse) p-1 shadow-(--shadow-toolbar-floating)'>
        <div className='flex w-28.5 flex-col items-center gap-2 rounded-sm border border-dashed border-(--border-neutral-light-hover) bg-(--background-common-inverse) p-3'>
          <Icon size={16} className='text-(--content-neutral-medium)' aria-hidden='true' />
          <span className='font-medium text-(--content-neutral-medium) t-legacy-10'>{label}</span>
        </div>
      </div>
    </div>
  );
}

const PREVIEWS: Record<OptionType, ReactNode> = {
  text_input: (
    <div className='flex h-15 w-full flex-col items-center justify-end py-3'>
      <div className={`flex h-8.25 w-full items-center px-3 ${fieldClass}`}>
        <span className={previewTextClass}>Enter your name...</span>
      </div>
    </div>
  ),
  text_area: (
    <div className={`flex h-15 w-full items-start px-3 py-2.5 ${fieldClass}`}>
      <span className={previewTextClass}>Enter your name...</span>
    </div>
  ),
  dropdown: (
    <div className={`flex h-8.25 w-full items-center gap-2 px-3 ${fieldClass}`}>
      <span className={`min-w-0 flex-1 truncate ${previewTextClass}`}>Select...</span>
      <ChevronDown
        size={16}
        className='shrink-0 text-(--content-neutral-medium)'
        aria-hidden='true'
      />
    </div>
  ),
  dropdown_swatch: (
    <div className={`flex h-8.25 width-148 items-center gap-2 px-3 ${fieldClass}`}>
      <span className='flex min-w-0 flex-1 items-center gap-2'>
        <Image
          width={20}
          height={20}
          src={OPTION_SWATCH_IMAGES[0]}
          alt=''
          className='size-5 shrink-0 rounded-sm border-hairline border-(--border-neutral-light-hover) object-cover'
        />
        <span className='min-w-0 flex-1 truncate font-medium text-(--content-neutral-medium) t-legacy-10'>
          Value 1
        </span>
      </span>
      <ChevronDown
        size={16}
        className='shrink-0 text-(--content-neutral-medium)'
        aria-hidden='true'
      />
    </div>
  ),
  image_vector_swatch: (
    <div className='flex w-full items-start justify-center gap-1'>
      {OPTION_SWATCH_IMAGES.map((src, index) => (
        <span
          key={src}
          className={`size-8.25 shrink-0 overflow-hidden rounded-sm ${
            index === 0
              ? 'border border-(--border-primary-default) shadow-(--shadow-toolbar-floating)'
              : ''
          }`}
        >
          <Image
            width={33}
            height={33}
            src={src}
            alt=''
            className='h-full w-full rounded-sm object-cover'
          />
        </span>
      ))}
    </div>
  ),
  text_swatch: (
    <div className='flex w-full items-center justify-center gap-1'>
      {TEXT_SWATCH_VALUES.map((value, index) => (
        <span
          key={value}
          className={`flex size-8.25 shrink-0 items-center justify-center overflow-hidden rounded-sm bg-(--background-common-surface) ${
            index === 0
              ? 'border border-(--border-primary-default) shadow-(--shadow-toolbar-floating)'
              : 'border-hairline'
          }`}
        >
          <span className='truncate px-1 leading-6 font-semibold text-(length:--font-size-8) text-(--content-neutral-medium)'>
            {value}
          </span>
        </span>
      ))}
    </div>
  ),
  image_upload: <UploadPreview Icon={ImageUp} label='Image' />,
  vector_upload: <UploadPreview Icon={Flower} label='Vector' />,
};

interface CustomOptionCardProps {
  type: OptionType;
  onAdd: (type: OptionType) => void;
}

export default function CustomOptionCard({ type, onAdd }: CustomOptionCardProps) {
  return (
    <RACButton
      className='flex w-full cursor-pointer flex-col items-center justify-end gap-4 overflow-hidden rounded-lg bg-(--background-neutral-light) px-4 py-6'
      onPress={() => onAdd(type)}
    >
      {PREVIEWS[type]}
      <span className='font-medium text-(--content-neutral-medium) t-legacy-10'>
        {OPTION_TYPE_LABELS[type]}
      </span>
    </RACButton>
  );
}
