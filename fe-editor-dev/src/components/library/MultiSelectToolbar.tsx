'use client';

import { CopyPlus, Folder, Trash2, X } from 'lucide-react';
import type { ReactNode } from 'react';
import { Focusable } from 'react-aria-components';
import IconButton from '@/components/system/IconButton/IconButton';
import Tooltip from '@/components/system/Tooltip/Tooltip';

interface MultiSelectToolbarProps {
  count: number;
  onClear: () => void;
  onMove?: () => void;
  onDuplicate?: () => void;
  onDelete?: () => void;
  movePanel?: ReactNode;
  isMoveOpen?: boolean;
  moveLabel?: string;
  isDisabled?: boolean;
  isMoveDisabled?: boolean;
  deleteDisabledReason?: string;
}

export default function MultiSelectToolbar({
  count,
  onClear,
  onMove,
  onDuplicate,
  onDelete,
  movePanel,
  isMoveOpen,
  moveLabel = 'Move to library',
  isDisabled = false,
  isMoveDisabled = false,
  deleteDisabledReason,
}: MultiSelectToolbarProps) {
  return (
    <div className='pointer-events-none absolute inset-x-0 bottom-8 z-20 flex flex-col items-center gap-3'>
      {movePanel && <div className='pointer-events-auto'>{movePanel}</div>}

      <div className='pointer-events-auto flex items-center gap-12 rounded-2xl bg-(--background-common-surface) px-4 py-1 shadow-(--effect-elevation-bottom-100)'>
        <div className='flex items-center gap-2'>
          <IconButton
            size='24'
            icon={<X size={16} />}
            aria-label='Clear selection'
            onPress={onClear}
            isDisabled={isDisabled}
          />
          <span className='whitespace-nowrap t14-semibold text-(--content-neutral-medium)'>
            {count} selected
          </span>
        </div>

        <div className='flex items-center gap-4'>
          {onMove && (
            <Tooltip content={moveLabel}>
              <IconButton
                size='40'
                icon={<Folder size={24} />}
                aria-label={moveLabel}
                className={isMoveOpen ? 'bg-(--background-neutral-light-hover)!' : undefined}
                onPress={onMove}
                isDisabled={isDisabled || isMoveDisabled}
              />
            </Tooltip>
          )}
          {onDuplicate && (
            <Tooltip content='Duplicate'>
              <IconButton
                size='40'
                icon={<CopyPlus size={24} />}
                aria-label='Duplicate'
                onPress={onDuplicate}
                isDisabled={isDisabled}
              />
            </Tooltip>
          )}
          <Tooltip content={deleteDisabledReason ?? 'Delete'}>
            <Focusable>
              <span className='inline-flex'>
                <IconButton
                  size='40'
                  icon={<Trash2 size={24} />}
                  aria-label='Delete'
                  className={deleteDisabledReason ? 'pointer-events-none' : undefined}
                  onPress={onDelete}
                  isDisabled={isDisabled || !!deleteDisabledReason}
                />
              </span>
            </Focusable>
          </Tooltip>
        </div>
      </div>
    </div>
  );
}
