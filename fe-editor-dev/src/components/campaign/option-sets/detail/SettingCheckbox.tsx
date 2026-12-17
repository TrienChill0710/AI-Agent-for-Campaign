'use client';

import type { ReactNode } from 'react';
import Checkbox from '@/components/system/Checkbox/Checkbox';

interface SettingCheckboxProps {
  label: string;
  isSelected: boolean;
  onChange: (isSelected: boolean) => void;
  children?: ReactNode;
}

export default function SettingCheckbox({
  label,
  isSelected,
  onChange,
  children,
}: SettingCheckboxProps) {
  return (
    <div className='flex flex-col gap-3 py-1'>
      <Checkbox
        isSelected={isSelected}
        onChange={onChange}
        className='t12-medium! data-selected:text-(--content-primary-default)'
      >
        {label}
      </Checkbox>
      {isSelected && children}
    </div>
  );
}
