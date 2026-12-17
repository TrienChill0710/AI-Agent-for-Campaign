'use client';

import type React from 'react';

export type PillTabOption = {
  value: string;
  label: string;
};

export interface PillTabsProps {
  options: PillTabOption[];
  value: string;
  onChange: (value: string) => void;
  className?: string;
}

export default function PillTabs({
  options,
  value,
  onChange,
  className,
}: PillTabsProps): React.ReactElement {
  return (
    <div className={['flex items-center gap-2', className].filter(Boolean).join(' ')}>
      {options.map((option) => {
        const isActive = option.value === value;
        return (
          <button
            key={option.value}
            type='button'
            onClick={() => onChange(option.value)}
            className={[
              'flex h-8 items-center justify-center gap-0 rounded-lg px-3 py-2 transition-colors cursor-pointer t12-semibold',
              isActive
                ? 'border border-(--border-primary-selected) bg-(--background-primary-subtle) text-(--content-primary-default)'
                : 'border border-(--border-neutral-light) bg-white text-(--content-neutral-medium) hover:bg-(--background-neutral-light)',
            ].join(' ')}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
