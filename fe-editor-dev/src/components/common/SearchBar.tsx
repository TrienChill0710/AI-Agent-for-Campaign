'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import SearchField from '@/components/system/SearchField/SearchField';
import { DEBOUNCE_SEARCH_MS } from '@/constants/common.constant';

export type SearchResultType = 'library' | 'collection' | 'clipart';

export interface SearchResult {
  id: string;
  type: SearchResultType;
  name: string;
  imageUrl?: string;
  itemCount?: number;
}

interface SearchBarProps {
  placeholder?: string;
  value?: string;
  onChange?: (value: string) => void;
  onSearch?: (value: string) => void;
  onResultClick?: (result: SearchResult) => void;
  results?: SearchResult[];
  isLoading?: boolean;
  className?: string;
  width?: string;
  enableDropdown?: boolean;
}

const typeLabels: Record<SearchResultType, string> = {
  library: 'Library',
  collection: 'Collection',
  clipart: 'Clipart',
};

const typeColors: Record<SearchResultType, string> = {
  library: 'bg-(--background-primary-subtle) text-(--content-primary-default)',
  collection: 'bg-(--background-info-subtle) text-(--content-info-default)',
  clipart: 'bg-(--background-success-subtle) text-(--content-success-default)',
};

export default function SearchBar({
  placeholder = 'Search products...',
  value: controlledValue,
  onChange: onChangeProp,
  onSearch,
  onResultClick,
  results = [],
  isLoading = false,
  className = '',
  width = 'w-[253px]', // design-allow-arbitrary: legacy layout/styling
  enableDropdown = true,
}: SearchBarProps) {
  const isControlled = controlledValue !== undefined;
  const [internalValue, setInternalValue] = useState('');
  const searchValue = isControlled ? controlledValue : internalValue;
  const [showDropdown, setShowDropdown] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const debounceRef = useRef<NodeJS.Timeout>(undefined);

  const handleFocus = () => {
    setShowDropdown(true);
    onSearch?.(searchValue.trim());
  };

  const handleBlur = () => {
    setTimeout(() => {
      setShowDropdown(false);
    }, 200);
  };

  const handleResultClick = (result: SearchResult) => {
    onResultClick?.(result);
    setShowDropdown(false);
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setShowDropdown(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const hasResults = results.length > 0;

  return (
    <div ref={containerRef} className={`relative z-50 ${width} ${className}`}>
      <SearchField
        placeholder={placeholder}
        value={searchValue}
        onChange={(val) => {
          if (isControlled) {
            onChangeProp?.(val);
          } else {
            setInternalValue(val);
          }
          clearTimeout(debounceRef.current);
          debounceRef.current = setTimeout(() => {
            onSearch?.(val.trim());
          }, DEBOUNCE_SEARCH_MS);
        }}
        onFocus={handleFocus}
        onBlur={handleBlur}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            clearTimeout(debounceRef.current);
            onSearch?.(searchValue.trim());
          }
        }}
      />

      {/* Dropdown Results - Show when focused */}
      {enableDropdown && showDropdown && (
        <div className='absolute top-full left-0 mt-1 w-(--width-search-dropdown) max-h-(--height-search-dropdown-max) bg-(--background-common-surface) border border-(--border-neutral-light) rounded-xl shadow-(--effect-elevation-bottom-100) z-50 overflow-y-auto p-4'>
          {isLoading ? (
            <div className='py-8 text-center'>
              <div className='inline-block w-5 h-5 border-2 border-(--content-primary-default) border-t-transparent rounded-full animate-spin' />
              <p className='text-sm text-(--content-neutral-medium) mt-2'>Searching...</p>
            </div>
          ) : hasResults ? (
            <div className='flex flex-col gap-2'>
              {results.map((result) => (
                <div
                  key={`${result.type}-${result.id}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleResultClick(result);
                  }}
                  className='flex items-center gap-3 p-3 cursor-pointer hover:bg-(--background-primary-subtle) transition-colors rounded-lg'
                >
                  {/* Image */}
                  <div className='w-10 h-10 rounded-lg bg-(--background-neutral-medium) overflow-hidden shrink-0'>
                    {result.imageUrl ? (
                      <Image
                        src={result.imageUrl}
                        alt={result.name}
                        width={40}
                        height={40}
                        className='w-full h-full object-cover'
                      />
                    ) : (
                      <div className='w-full h-full bg-(--background-neutral-light) flex items-center justify-center'>
                        <span className='text-(--content-neutral-light) text-xs'>No img</span>
                      </div>
                    )}
                  </div>

                  {/* Content */}
                  <div className='flex-1 min-w-0'>
                    <p className='text-sm font-medium text-(--content-neutral-strong) truncate'>
                      {result.name}
                    </p>
                    {result.itemCount !== undefined && (
                      <p className='text-xs text-(--content-neutral-medium)'>
                        {result.itemCount} items
                      </p>
                    )}
                  </div>

                  {/* Type Badge */}
                  <span
                    className={`text-xs font-medium px-2 py-1 rounded-md shrink-0 ${typeColors[result.type]}`}
                  >
                    {typeLabels[result.type]}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className='py-8 text-center'>
              <p className='text-sm text-(--content-neutral-medium)'>
                {searchValue.length > 0
                  ? `No results found for "${searchValue}"`
                  : 'No data available'}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
