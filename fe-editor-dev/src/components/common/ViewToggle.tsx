'use client';

import clsx from 'clsx';
import { LayoutGrid, LayoutList } from 'lucide-react';
import type { ViewMode } from '@/types/order.types';

interface ViewToggleProps {
  value: ViewMode;
  onChange: (mode: ViewMode) => void;
  className?: string;
}

export default function ViewToggle({ value, onChange, className }: ViewToggleProps) {
  return (
    <div
      className={clsx(
        'flex items-center bg-(--background-neutral-light) border border-(--border-neutral-light) rounded-xl p-1',
        className,
      )}
    >
      <button
        type='button'
        onClick={() => onChange('list')}
        className={clsx(
          'flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer',
          value === 'list'
            ? 'bg-(--background-common-surface) text-(--content-neutral-strong) shadow-sm'
            : 'text-(--content-neutral-medium) hover:text-(--content-neutral-strong)',
        )}
      >
        <LayoutList className='w-3 h-3' />
        List View
      </button>
      <button
        type='button'
        onClick={() => onChange('grid')}
        className={clsx(
          'flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer',
          value === 'grid'
            ? 'bg-(--background-common-surface) text-(--content-neutral-strong) shadow-sm'
            : 'text-(--content-neutral-medium) hover:text-(--content-neutral-strong)',
        )}
      >
        <LayoutGrid className='w-3 h-3' />
        Grid View
      </button>
    </div>
  );
}
