'use client';

import clsx from 'clsx';
import { ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import React from 'react';

interface PaginationProps {
  current: number;
  pageSize: number;
  total: number;
  onChange?: (page: number, pageSize: number) => void;
  pageSizeOptions?: number[];
  className?: string;
}

export default function Pagination({
  current,
  pageSize,
  total,
  onChange,
  pageSizeOptions = [10, 20, 50, 100],
  className,
}: PaginationProps) {
  const [showPageSizeDropdown, setShowPageSizeDropdown] = React.useState(false);
  const dropdownRef = React.useRef<HTMLDivElement>(null);

  const totalPages = Math.ceil(total / pageSize);

  React.useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowPageSizeDropdown(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handlePageChange = (page: number) => {
    if (page >= 1 && page <= totalPages && page !== current) {
      onChange?.(page, pageSize);
    }
  };

  const handlePageSizeChange = (newPageSize: number) => {
    onChange?.(1, newPageSize);
    setShowPageSizeDropdown(false);
  };

  const renderPageNumbers = () => {
    const pages: React.ReactNode[] = [];
    const maxVisiblePages = 5;

    let startPage = Math.max(1, current - Math.floor(maxVisiblePages / 2));
    const endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);

    if (endPage - startPage + 1 < maxVisiblePages) {
      startPage = Math.max(1, endPage - maxVisiblePages + 1);
    }

    // First page
    if (startPage > 1) {
      pages.push(
        <button
          key={1}
          type='button'
          onClick={() => handlePageChange(1)}
          className='w-8 h-8 rounded-full text-xs font-medium text-(--content-neutral-medium) hover:bg-(--background-neutral-light) transition-colors cursor-pointer'
        >
          1
        </button>,
      );
      if (startPage > 2) {
        pages.push(
          <span
            key='ellipsis-start'
            className='w-8 h-8 flex items-center justify-center text-xs font-medium text-(--content-neutral-medium)'
          >
            ...
          </span>,
        );
      }
    }

    // Visible pages
    for (let i = startPage; i <= endPage; i++) {
      pages.push(
        <button
          key={i}
          type='button'
          onClick={() => handlePageChange(i)}
          className={clsx(
            'w-8 h-8 text-xs transition-colors cursor-pointer',
            i === current
              ? 'rounded-lg bg-(--background-primary-default) text-white font-semibold'
              : 'rounded-full font-medium text-(--content-neutral-medium) hover:bg-(--background-neutral-light)',
          )}
        >
          {i}
        </button>,
      );
    }

    // Last page
    if (endPage < totalPages) {
      if (endPage < totalPages - 1) {
        pages.push(
          <span
            key='ellipsis-end'
            className='w-8 h-8 flex items-center justify-center text-xs font-medium text-(--content-neutral-medium)'
          >
            ...
          </span>,
        );
      }
      pages.push(
        <button
          type='button'
          key={totalPages}
          onClick={() => handlePageChange(totalPages)}
          className='w-8 h-8 rounded-full text-xs font-medium text-(--content-neutral-medium) hover:bg-(--background-neutral-light) transition-colors cursor-pointer'
        >
          {totalPages}
        </button>,
      );
    }

    return pages;
  };

  if (total === 0) return null;

  return (
    <div className={clsx('flex items-center justify-end gap-3', className)}>
      {/* Previous button */}
      <button
        type='button'
        onClick={() => handlePageChange(current - 1)}
        disabled={current === 1}
        className={clsx(
          'w-8 h-8 flex items-center justify-center rounded-full transition-colors cursor-pointer',
          current === 1
            ? 'text-(--content-neutral-medium)/50 cursor-not-allowed'
            : 'text-(--content-neutral-medium) hover:bg-(--background-neutral-light)',
        )}
      >
        <ChevronLeft size={16} />
      </button>

      {/* Page numbers */}
      <div className='flex items-center gap-1'>{renderPageNumbers()}</div>

      {/* Next button */}
      <button
        type='button'
        onClick={() => handlePageChange(current + 1)}
        disabled={current === totalPages}
        className={clsx(
          'w-8 h-8 flex items-center justify-center rounded-full transition-colors cursor-pointer',
          current === totalPages
            ? 'text-(--content-neutral-medium)/50 cursor-not-allowed'
            : 'text-(--content-neutral-strong) hover:bg-(--background-neutral-light)',
        )}
      >
        <ChevronRight size={16} />
      </button>

      {/* Page size selector */}
      <div ref={dropdownRef} className='relative'>
        <button
          type='button'
          onClick={() => setShowPageSizeDropdown(!showPageSizeDropdown)}
          className='flex items-center gap-2 h-10 px-3 text-xs font-medium text-(--content-neutral-medium) bg-(--background-common-surface) border border-(--border-neutral-light) rounded-xl hover:border-(--border-neutral-medium) transition-colors cursor-pointer'
        >
          {pageSize} / page
          <ChevronDown
            size={12}
            className={clsx(
              'text-(--content-neutral-medium) transition-transform',
              showPageSizeDropdown && 'rotate-180',
            )}
          />
        </button>

        {showPageSizeDropdown && (
          <div className='absolute bottom-full left-0 mb-1 py-1 bg-(--background-common-surface) border border-(--border-neutral-light) rounded-xl shadow-lg z-50 min-w-full'>
            {pageSizeOptions.map((size) => (
              <button
                key={size}
                type='button'
                onClick={() => handlePageSizeChange(size)}
                className={clsx(
                  'w-full px-3 py-2 text-xs font-medium text-left transition-colors cursor-pointer',
                  size === pageSize
                    ? 'bg-(--background-primary-subtle) text-(--content-primary-default)'
                    : 'text-(--content-neutral-strong) hover:bg-(--background-neutral-light)',
                )}
              >
                {size} / page
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
