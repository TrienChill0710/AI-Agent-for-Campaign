'use client';

import { ArrowUpAZ, ChevronDown } from 'lucide-react';
import { Button } from 'react-aria-components';
import Menu, { MenuItem, MenuTrigger } from '@/components/system/Menu/Menu';

export type SortOption = {
  key: string;
  label: string;
};

const defaultSortOptions: SortOption[] = [
  { key: 'name_asc', label: 'Name (A → Z)' },
  { key: 'name_desc', label: 'Name (Z → A)' },
  { key: 'recently_created', label: 'Recently Created' },
  { key: 'recently_updated', label: 'Recently Updated' },
  { key: 'number_of_items', label: 'Number of Items' },
  { key: 'none', label: 'None' },
];

interface SortDropdownProps {
  options?: SortOption[];
  value?: string;
  onChange?: (value: string) => void;
  className?: string;
  showChevron?: boolean;
  buttonClassName?: string;
  popoverClassName?: string;
  menuClassName?: string;
  itemClassName?: string;
}

export default function SortDropdown({
  options = defaultSortOptions,
  value,
  onChange,
  className = '',
  showChevron = false,
  buttonClassName = '',
  popoverClassName,
  menuClassName = 'max-w-[172px]! min-w-[172px]!', // design-allow-arbitrary: legacy layout/styling
  itemClassName = 'font-normal!',
}: SortDropdownProps) {
  const selectedLabel = options.find((option) => option.key === value)?.label;

  return (
    <div className={className}>
      <MenuTrigger>
        <Button
          className={`bg-(--background-common-surface) border border-(--border-neutral-light) rounded-xl h-9 px-3 flex items-center gap-2 cursor-pointer hover:bg-(--background-neutral-light) transition-colors outline-none ${buttonClassName}`}
        >
          <ArrowUpAZ size={16} className='text-(--content-neutral-medium)' />
          <span className='font-medium text-xs leading-4 text-(--content-neutral-medium)'>
            {selectedLabel ? `Sort by: ${selectedLabel}` : 'Sort by'}
          </span>
          {showChevron && (
            <ChevronDown size={16} className='text-(--content-neutral-medium)' aria-hidden />
          )}
        </Button>
        <Menu
          selectionMode='single'
          selectedKeys={value ? new Set([value]) : new Set()}
          onAction={(key) => onChange?.(key as string)}
          className={menuClassName}
          popoverClassName={popoverClassName}
        >
          {options.map((option) => (
            <MenuItem key={option.key} id={option.key} className={itemClassName}>
              {option.label}
            </MenuItem>
          ))}
        </Menu>
      </MenuTrigger>
    </div>
  );
}
