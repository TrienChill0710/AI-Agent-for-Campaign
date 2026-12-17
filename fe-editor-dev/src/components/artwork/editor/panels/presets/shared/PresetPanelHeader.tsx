'use client';

import { X } from 'lucide-react';
import type React from 'react';
import SearchField, { type SearchFieldProps } from '@/components/system/SearchField/SearchField';
import Text from '@/components/system/Text/Text';

interface PresetPanelHeaderProps {
  title: string;
  onClose: () => void;
  showSearch?: boolean;
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  onSearchSubmit?: (value: string) => void;
  searchPlaceholder?: string;
  searchAriaLabel?: string;
  searchSize?: SearchFieldProps['size'];
  searchMaxLength?: number;
  searchAction?: React.ReactNode;
  titleNode?: React.ReactNode;
  actions?: React.ReactNode;
  belowTitle?: React.ReactNode;
  className?: string;
}

export default function PresetPanelHeader({
  title,
  onClose,
  showSearch = false,
  searchValue,
  onSearchChange,
  onSearchSubmit,
  searchPlaceholder = 'Search...',
  searchAriaLabel,
  searchSize,
  searchMaxLength,
  searchAction,
  titleNode,
  actions,
  belowTitle,
  className,
}: PresetPanelHeaderProps): React.ReactElement {
  return (
    <div className={['flex flex-col gap-3 px-4 pt-5', className].filter(Boolean).join(' ')}>
      <div className='flex h-6 items-center justify-between gap-4'>
        {titleNode ?? (
          <Text size='12' weight='semibold' color='muted' className='min-w-0 flex-1 truncate'>
            {title}
          </Text>
        )}
        <div className='flex shrink-0 items-center gap-2'>
          {actions}
          <button
            type='button'
            aria-label='Close'
            onClick={onClose}
            className='flex size-6 cursor-pointer items-center justify-center rounded-lg p-1 transition-colors hover:bg-(--background-neutral-subtle)'
          >
            <X size={16} className='text-(--content-neutral-medium)' />
          </button>
        </div>
      </div>

      {belowTitle && <div className='pt-1'>{belowTitle}</div>}
      {showSearch && (
        <div className='flex items-center gap-2 pt-1'>
          <SearchField
            value={searchValue}
            onChange={onSearchChange}
            onSubmit={onSearchSubmit}
            placeholder={searchPlaceholder}
            size={searchSize}
            maxLength={searchMaxLength}
            aria-label={searchAriaLabel ?? `Search ${title.toLowerCase()}`}
            className='min-w-0 flex-1'
          />
          {searchAction}
        </div>
      )}
    </div>
  );
}
