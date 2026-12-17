'use client';

import type React from 'react';
import type { Key } from 'react-aria-components';
import Select, { SelectItem } from '@/components/system/Select/Select';

interface ImageFillSectionProps {
  value: 'fill' | 'fit';
  onChange?: (value: 'fill' | 'fit') => void;
}

export const ImageFillSection: React.FC<ImageFillSectionProps> = ({ value, onChange }) => {
  const handleChange = (key: Key | null) => {
    if (key) onChange?.(key as 'fill' | 'fit');
  };

  return (
    <div className='flex flex-col gap-4'>
      <p className='font-semibold text-xs text-(--content-neutral-medium) leading-4'>Image fill</p>

      <Select
        triggerClassName='h-9!'
        label='Fill mode'
        selectedKey={value}
        onSelectionChange={handleChange}
        className='w-full! pt-1.5!'
      >
        <SelectItem key='fill' id='fill'>
          Fill
        </SelectItem>
        <SelectItem key='fit' id='fit'>
          Fit
        </SelectItem>
      </Select>
    </div>
  );
};
