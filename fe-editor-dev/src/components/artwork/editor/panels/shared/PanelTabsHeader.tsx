'use client';

import { ChevronLeft, X } from 'lucide-react';
import type React from 'react';
import IconButton from '@/components/system/IconButton/IconButton';

export interface PanelTab<T extends string> {
  id: T;
  label: string;
}

interface PanelTabsHeaderProps<T extends string> {
  tabs: PanelTab<T>[];
  value: T;
  onChange: (id: T) => void;
  onClose: () => void;
  ariaLabel: string;
  closeLabel: string;
}

const tabClass = (selected: boolean) =>
  `t12-medium relative flex h-7.5 cursor-pointer items-center px-0.5 outline-none transition-colors ${
    selected ? 't12-semibold text-(--content-neutral-strong)' : 'text-(--content-neutral-medium)'
  }`;

export function PanelTabsHeader<T extends string>({
  tabs,
  value,
  onChange,
  onClose,
  ariaLabel,
  closeLabel,
}: PanelTabsHeaderProps<T>): React.ReactElement {
  return (
    <div className='flex h-12.5 shrink-0 items-start justify-between border-b border-(--border-neutral-light) px-4 pt-5'>
      <div role='tablist' aria-label={ariaLabel} className='flex items-center gap-3'>
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type='button'
            role='tab'
            aria-selected={value === tab.id}
            onClick={() => onChange(tab.id)}
            className={tabClass(value === tab.id)}
          >
            {tab.label}
            {value === tab.id ? (
              <span className='absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-(--content-neutral-strong)' />
            ) : null}
          </button>
        ))}
      </div>
      <IconButton
        size='24'
        icon={<X className='text-(--content-neutral-medium)' />}
        aria-label={closeLabel}
        onPress={onClose}
        className='rounded-lg!'
      />
    </div>
  );
}

export function PanelBackHeader({
  title,
  onBack,
  onClose,
  closeLabel,
  className,
}: {
  title: string;
  onBack?: () => void;
  onClose: () => void;
  closeLabel: string;
  className?: string;
}): React.ReactElement {
  return (
    <div
      className={[
        'flex h-16 shrink-0 items-start gap-2 border-b border-(--border-neutral-light) px-4 pt-5',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {onBack ? (
        <IconButton
          size='24'
          icon={<ChevronLeft className='text-(--content-neutral-medium)' />}
          aria-label='Back'
          onPress={onBack}
          className='rounded-lg!'
        />
      ) : null}
      <span className='t12-semibold flex h-6 min-w-0 flex-1 items-center truncate text-(--content-neutral-medium)'>
        {title}
      </span>
      <IconButton
        size='24'
        icon={<X className='text-(--content-neutral-medium)' />}
        aria-label={closeLabel}
        onPress={onClose}
        className='rounded-lg!'
      />
    </div>
  );
}
