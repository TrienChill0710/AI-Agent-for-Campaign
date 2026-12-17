'use client';

import clsx from 'clsx';
import { Check, ChevronDown, Store } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { Store as StoreType } from '@/types/order.types';

interface StoreSelectorProps {
  value?: string | null;
  onChange?: (storeId: string | null) => void;
  stores: StoreType[];
  placeholder?: string;
  className?: string;
}

export default function StoreSelector({
  value,
  onChange,
  stores,
  placeholder = 'Select store',
  className,
}: StoreSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedStore = stores.find((s) => s.id === value);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = (storeId: string) => {
    onChange?.(storeId === value ? null : storeId);
    setIsOpen(false);
  };

  return (
    <div ref={containerRef} className={clsx('relative', className)}>
      <button
        type='button'
        onClick={() => setIsOpen(!isOpen)}
        className={clsx(
          'flex items-center justify-between gap-2 h-10 px-3 bg-(--background-common-surface) border rounded-xl transition-colors w-[200px] cursor-pointer', // design-allow-arbitrary: legacy layout/styling
          isOpen
            ? 'border-(--border-primary-default)'
            : 'border-(--border-neutral-light) hover:border-(--border-neutral-medium)',
        )}
      >
        <div className='flex items-center gap-2'>
          <Store size={16} className='text-(--content-neutral-medium) shrink-0' />
          <span className='text-xs font-medium text-(--content-neutral-medium) whitespace-nowrap'>
            {selectedStore ? `Store: ${selectedStore.name}` : placeholder}
          </span>
        </div>
        <ChevronDown
          size={12}
          className={clsx(
            'text-(--content-neutral-medium) shrink-0 transition-transform',
            isOpen && 'rotate-180',
          )}
        />
      </button>

      {isOpen && (
        <div className='absolute top-full left-0 mt-1 py-2 bg-(--background-common-surface) border border-(--border-neutral-light) rounded-xl shadow-lg z-50 min-w-full'>
          {stores.map((store) => (
            <button
              key={store.id}
              type='button'
              onClick={() => handleSelect(store.id)}
              className={clsx(
                'w-full flex items-center gap-2 px-3 py-2 text-sm transition-colors',
                store.id === value
                  ? 'bg-(--background-primary-subtle) text-(--content-primary-default)'
                  : 'text-(--content-neutral-strong) hover:bg-(--background-neutral-light)',
              )}
            >
              <span className='flex-1 text-left'>{store.name}</span>
              {store.id === value && <Check className='w-4 h-4' />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
