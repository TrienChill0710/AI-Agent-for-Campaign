'use client';

import { X } from 'lucide-react';
import { Button as RACButton } from 'react-aria-components';
import SegmentedTab from '@/components/system/SegmentedTab/SegmentedTab';
import type { OptionSetsViewMode } from './useOptionSetsState';

const VIEW_MODE_ITEMS = [
  { id: 'setup', label: 'Setup' },
  { id: 'preview', label: 'Preview as buyer' },
];

interface OptionSetsHeaderProps {
  viewMode: OptionSetsViewMode;
  onViewModeChange: (mode: OptionSetsViewMode) => void;
  onClose: () => void;
}

export default function OptionSetsHeader({
  viewMode,
  onViewModeChange,
  onClose,
}: OptionSetsHeaderProps) {
  return (
    <div className='flex shrink-0 items-center justify-between gap-2 p-4'>
      <div className='flex min-w-0 flex-1 items-center'>
        <h2 className='whitespace-nowrap text-(--content-foreground) tracking-tighter t24-semibold'>
          Create option sets
        </h2>
      </div>
      <SegmentedTab
        items={VIEW_MODE_ITEMS}
        size='small'
        selectedKey={viewMode}
        onSelectionChange={(key) => onViewModeChange(key as OptionSetsViewMode)}
        aria-label='Option sets view mode'
      />
      <div className='flex min-w-0 flex-1 items-center justify-end'>
        <RACButton
          className='flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border-none bg-transparent text-(--content-neutral-strong) hover:bg-black/4'
          aria-label='Close'
          onPress={onClose}
        >
          <X size={24} aria-hidden='true' />
        </RACButton>
      </div>
    </div>
  );
}
