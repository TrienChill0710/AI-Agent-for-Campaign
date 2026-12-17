'use client';

import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import classNames from 'classnames';
import { Copy, GripVertical, Trash } from 'lucide-react';
import Image from 'next/image';
import { Focusable, Button as RACButton } from 'react-aria-components';
import Checkbox from '@/components/system/Checkbox/Checkbox';
import Tooltip from '@/components/system/Tooltip/Tooltip';
import type { CampaignOption } from '@makeit-pod/core/personalization/options/types';
import PanelIconButton from './PanelIconButton';

interface OptionRowProps {
  option: CampaignOption;
  isSelected: boolean;
  onPress: () => void;
  onToggle: (isSelected: boolean) => void;
  onCopy: () => void;
  onRemove: () => void;
  onHoverChange: (isHovered: boolean) => void;
}

const revealClass = 'invisible group-has-data-focus-visible:visible group-hover:visible';

export default function OptionRow({
  option,
  isSelected,
  onPress,
  onToggle,
  onCopy,
  onRemove,
  onHoverChange,
}: OptionRowProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: option.id });

  return (
    <div
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        zIndex: isDragging ? 10 : undefined,
      }}
      onPointerEnter={() => onHoverChange(true)}
      onPointerLeave={() => onHoverChange(false)}
      className={classNames(
        'group relative isolate flex w-full shrink-0 items-center gap-2.5 rounded-lg border p-3 transition-colors',
        isSelected
          ? 'border-(--border-primary-light-pressed) bg-(--background-primary-subtle)'
          : 'border-(--border-neutral-light) bg-(--background-common-inverse) hover:border-(--border-neutral-light-hover) hover:bg-(--background-neutral-light)',
      )}
    >
      <span className='relative z-1 size-6 shrink-0'>
        <span
          className={classNames(
            'block size-full overflow-hidden rounded-sm border border-(--border-neutral-light) group-has-data-focus-visible:invisible group-hover:invisible',
            isSelected && 'invisible',
          )}
        >
          {option.thumbnail ? (
            <Image
              width={24}
              height={24}
              src={option.thumbnail}
              alt=''
              className='h-full w-full object-cover'
            />
          ) : (
            <span className='block h-full w-full bg-(--background-neutral-light)' />
          )}
        </span>
        <span
          className={classNames(
            'absolute inset-0 flex items-center justify-center',
            !isSelected && revealClass,
          )}
        >
          <Checkbox
            isSelected={isSelected}
            onChange={onToggle}
            aria-label={`Select ${option.label}`}
          />
        </span>
      </span>
      <RACButton
        onPress={onPress}
        aria-label={option.label}
        className='absolute inset-0 cursor-pointer rounded-lg'
      />
      <span className='min-w-0 flex-1 truncate text-(--content-neutral-strong) t12-medium'>
        {option.label}
      </span>
      <span
        className={classNames(
          'relative flex shrink-0 items-center gap-3',
          !isSelected && revealClass,
        )}
      >
        <PanelIconButton Icon={Copy} label='Copy option' tooltip='Duplicate' onPress={onCopy} />
        <Tooltip content='Reorder' offset={6} isDisabled={isDragging}>
          <Focusable>
            <button
              ref={setActivatorNodeRef}
              type='button'
              aria-label='Reorder option'
              className={classNames(
                'flex size-6 shrink-0 items-center justify-center rounded-full text-(--content-neutral-strong) transition-colors hover:bg-(--background-neutral-medium) touch-none',
                isDragging ? 'cursor-grabbing bg-(--background-neutral-medium)' : 'cursor-grab',
              )}
              {...attributes}
              {...listeners}
            >
              <GripVertical size={16} aria-hidden='true' />
            </button>
          </Focusable>
        </Tooltip>
        <PanelIconButton Icon={Trash} label='Remove option' tooltip='Remove' onPress={onRemove} />
      </span>
    </div>
  );
}
