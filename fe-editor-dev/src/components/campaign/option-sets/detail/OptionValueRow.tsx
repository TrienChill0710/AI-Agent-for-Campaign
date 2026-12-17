'use client';

import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import classNames from 'classnames';
import { Eye, EyeOff, GripVertical, PencilLine, Plus, Trash } from 'lucide-react';
import Image from 'next/image';
import { Focusable, Button as RACButton } from 'react-aria-components';
import TextField from '@/components/system/TextField/TextField';
import Tooltip from '@/components/system/Tooltip/Tooltip';
import type { OptionValue } from '@makeit-pod/core/personalization/options/types';
import styles from '../../Campaign.module.css';
import { useValueThumbnail } from '../preview/LayoutTileThumbnails';
import { detailIconButtonClass } from './detailStyles';

interface OptionValueRowProps {
  value: OptionValue;
  showThumbnail: boolean;
  canDelete: boolean;
  isDeleteDisabled: boolean;
  onLabelChange: (label: string) => void;
  onToggleHidden: () => void;
  onChangeThumbnail: () => void;
  onDelete: () => void;
}

export default function OptionValueRow({
  value,
  showThumbnail,
  canDelete,
  isDeleteDisabled,
  onLabelChange,
  onToggleHidden,
  onChangeThumbnail,
  onDelete,
}: OptionValueRowProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: value.id });
  const thumbnail = useValueThumbnail(value);
  const thumbnailAction = value.thumbnail ? 'Change thumbnail' : 'Add thumbnail';

  return (
    <div
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        zIndex: isDragging ? 10 : undefined,
      }}
      className='relative flex w-full items-center gap-3'
    >
      <Tooltip content='Reorder' offset={6} isDisabled={isDragging}>
        <Focusable>
          <button
            ref={setActivatorNodeRef}
            type='button'
            aria-label='Reorder'
            className={classNames(
              detailIconButtonClass,
              'touch-none',
              isDragging ? 'cursor-grabbing bg-(--background-neutral-light-hover)' : 'cursor-grab',
            )}
            {...attributes}
            {...listeners}
          >
            <GripVertical size={12} aria-hidden='true' />
          </button>
        </Focusable>
      </Tooltip>
      <div
        className={classNames(
          'flex min-w-0 flex-1 items-center gap-3',
          value.hidden && 'opacity-50',
        )}
      >
        {showThumbnail && (
          <Tooltip content={thumbnailAction} offset={6}>
            <RACButton
              aria-label={thumbnailAction}
              onPress={onChangeThumbnail}
              className={classNames(
                'group relative flex size-12 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-lg border border-(--border-neutral-light) bg-(--background-common-surface) transition-colors hover:border-(--border-primary-default)',
                thumbnail
                  ? 'p-2'
                  : 'text-(--content-neutral-medium) hover:bg-(--background-primary-subtle) hover:text-(--content-primary-default)',
              )}
            >
              {thumbnail ? (
                <>
                  <Image
                    width={32}
                    height={32}
                    src={thumbnail}
                    alt=''
                    className='h-full w-full object-contain'
                  />
                  <span
                    className={classNames(
                      styles.thumbOverlay,
                      'absolute inset-0 hidden items-center justify-center bg-black/20 text-white group-hover:flex group-focus-visible:flex',
                    )}
                  >
                    <PencilLine size={16} aria-hidden='true' />
                  </span>
                </>
              ) : (
                <Plus size={24} aria-hidden='true' />
              )}
            </RACButton>
          </Tooltip>
        )}
        <TextField
          size='xs'
          aria-label='Value label'
          placeholder='Your label'
          value={value.label}
          onChange={onLabelChange}
          className='min-w-0 flex-1'
        />
      </div>
      <div className='flex items-center gap-2'>
        <Tooltip content={value.hidden ? 'Show' : 'Hide'} offset={6}>
          <RACButton
            aria-label={value.hidden ? 'Show value' : 'Hide value'}
            className={detailIconButtonClass}
            onPress={onToggleHidden}
          >
            {value.hidden ? (
              <EyeOff size={12} aria-hidden='true' />
            ) : (
              <Eye size={12} aria-hidden='true' />
            )}
          </RACButton>
        </Tooltip>
        {canDelete && (
          <Tooltip content='Delete' offset={6} isDisabled={isDeleteDisabled}>
            <RACButton
              aria-label='Delete value'
              isDisabled={isDeleteDisabled}
              className={classNames(
                detailIconButtonClass,
                isDeleteDisabled &&
                  'cursor-not-allowed text-(--content-others-disable) hover:bg-transparent',
              )}
              onPress={onDelete}
            >
              <Trash size={12} aria-hidden='true' />
            </RACButton>
          </Tooltip>
        )}
      </div>
    </div>
  );
}
