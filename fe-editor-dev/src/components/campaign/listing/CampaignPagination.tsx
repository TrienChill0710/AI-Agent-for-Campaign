'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import IconButton from '@/components/system/IconButton/IconButton';

interface CampaignPaginationProps {
  showGradient: boolean;
  rangeLabel: string;
  canGoPrevious: boolean;
  canGoNext: boolean;
  onPrevious: () => void;
  onNext: () => void;
}

export default function CampaignPagination({
  showGradient,
  rangeLabel,
  canGoPrevious,
  canGoNext,
  onPrevious,
  onNext,
}: CampaignPaginationProps) {
  return (
    <>
      {showGradient && (
        <div
          className='pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-linear-to-t from-(--background-common-surface) to-transparent'
          aria-hidden='true'
        />
      )}
      <nav
        aria-label='Campaign pages'
        className='absolute right-6 bottom-6 flex items-center gap-2 rounded-xl border border-(--border-neutral-light) bg-(--background-common-inverse) p-2 shadow-(--effect-elevation-bottom-100)'
      >
        <IconButton
          size='24'
          aria-label='Previous page'
          icon={<ChevronLeft size={16} aria-hidden />}
          isDisabled={!canGoPrevious}
          onPress={onPrevious}
        />
        <span
          className='w-14 px-2 py-1 text-center t12-bold text-(--content-neutral-medium)'
          aria-live='polite'
        >
          {rangeLabel}
        </span>
        <IconButton
          size='24'
          aria-label='Next page'
          icon={<ChevronRight size={16} aria-hidden />}
          isDisabled={!canGoNext}
          onPress={onNext}
        />
      </nav>
    </>
  );
}
