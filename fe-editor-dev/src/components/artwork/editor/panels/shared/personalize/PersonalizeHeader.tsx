'use client';

import type React from 'react';
import Toggle from '@/components/system/Toggle/Toggle';

export default function PersonalizeHeader({
  title,
  description,
  isSelected,
  onChange,
}: {
  title: string;
  description: string;
  isSelected: boolean;
  onChange: (value: boolean) => void;
}): React.ReactElement {
  return (
    <div className='flex flex-col gap-2'>
      <div className='flex items-center justify-between'>
        <span className='t14-semibold text-(--content-neutral-strong)'>{title}</span>
        <Toggle aria-label={title} isSelected={isSelected} onChange={onChange} />
      </div>
      <p className='t12-regular text-(--content-neutral-medium)'>{description}</p>
    </div>
  );
}
