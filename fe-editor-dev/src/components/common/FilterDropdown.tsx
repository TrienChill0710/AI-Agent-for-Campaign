'use client';

import { Check, ChevronDown } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { FilterOption } from '@/interfaces/mockup.interface';

interface FilterDropdownProps {
  label: string;
  options: FilterOption[];
  value: string[];
  onChange: (value: string[]) => void;
}

export default function FilterDropdown({ label, options, value, onChange }: FilterDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleToggleOption = (optionId: string) => {
    if (value.includes(optionId)) {
      onChange(value.filter((id) => id !== optionId));
    } else {
      onChange([...value, optionId]);
    }
  };

  return (
    <div className='relative' ref={dropdownRef}>
      <button
        type='button'
        onClick={() => setIsOpen(!isOpen)}
        className='flex items-center gap-[9px] text-sm text-(--content-neutral-strong) font-medium hover:text-(--content-primary-default) transition-colors cursor-pointer' // design-allow-arbitrary: legacy layout/styling
      >
        <span>{label}</span>
        <ChevronDown size={16} className={`transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div className='absolute top-full left-0 mt-2 min-w-(--width-filter-dropdown-min) bg-(--background-common-surface) border border-(--border-neutral-light) rounded-xl shadow-lg z-50'>
          {options.map((option) => {
            const isSelected = value.includes(option.id);
            return (
              <button
                key={option.id}
                type='button'
                onClick={() => handleToggleOption(option.id)}
                className='w-full p-3 text-left text-sm hover:bg-(--background-neutral-light) transition-colors cursor-pointer flex items-center gap-2'
              >
                <div
                  className={`w-4 h-4 rounded-md border flex items-center justify-center transition-colors ${
                    isSelected
                      ? 'border-(--border-primary-default) bg-(--background-primary-default)'
                      : 'border-(--border-neutral-default)'
                  }`}
                >
                  {isSelected && <Check size={12} className='text-white' />}
                </div>
                {option.color && (
                  <div
                    className={`w-4 h-4 rounded-full shrink-0 ${option.id === 'white' ? 'border border-(--border-neutral-light)' : ''}`}
                    style={{ backgroundColor: option.color }}
                  />
                )}
                <span className='t12-medium leading-4 text-(--content-neutral-medium)'>
                  {option.label}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
