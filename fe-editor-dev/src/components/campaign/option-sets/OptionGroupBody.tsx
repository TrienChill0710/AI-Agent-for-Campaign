'use client';

import { closestCenter, DndContext, type DragEndEvent } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import classNames from 'classnames';
import { Copy, SquareAsterisk, Trash } from 'lucide-react';
import { Button as RACButton } from 'react-aria-components';
import EmptyOption from '@/assets/images/campaign/empty_option.svg';
import Checkbox from '@/components/system/Checkbox/Checkbox';
import type { CampaignOption } from '@makeit-pod/core/personalization/options/types';
import OptionRow from './OptionRow';
import PanelEmptyState from './PanelEmptyState';
import PanelIconButton from './PanelIconButton';
import type { OptionGroupActions } from './types';
import { OPTION_SORT_MODIFIERS, useOptionSortSensors } from './useOptionSortSensors';

interface OptionGroupBodyProps {
  options: CampaignOption[];
  allOptions: CampaignOption[];
  selectedIds: ReadonlySet<string>;
  query: string;
  isPage: boolean;
  actions: OptionGroupActions;
}

export default function OptionGroupBody({
  options,
  allOptions,
  selectedIds,
  query,
  isPage,
  actions,
}: OptionGroupBodyProps) {
  const sensors = useOptionSortSensors();

  const groupSelectedIds = new Set(
    allOptions.filter((option) => selectedIds.has(option.id)).map((option) => option.id),
  );
  const hasSelection = groupSelectedIds.size > 0;
  const allIds = allOptions.map((option) => option.id);

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    actions.onReorder(String(active.id), String(over.id));
  };

  if (allOptions.length === 0) {
    return (
      <PanelEmptyState
        icon={<EmptyOption aria-hidden='true' />}
        title='No options yet'
        description='Add or create your first option to get started.'
        actionLabel='Add option'
        onAction={actions.onGoToAdd}
        variant={isPage ? 'page' : 'panel'}
      />
    );
  }

  const renderStatus = () => {
    if (query) {
      return (
        <span className='text-(--content-neutral-strong) t12-semibold'>
          {options.length} results
        </span>
      );
    }
    if (hasSelection) {
      return (
        <div className='flex w-full items-center justify-between'>
          <div className='flex min-w-0 flex-1 items-center gap-2'>
            <Checkbox
              isSelected
              onChange={() => actions.onTogglePage(allIds)}
              aria-label='Clear selection'
            />
            <span className='truncate text-(--content-neutral-medium) t12-semibold'>
              {groupSelectedIds.size} selected
            </span>
          </div>
          <div className='flex shrink-0 items-center gap-3'>
            <RACButton
              className='cursor-pointer text-(--content-primary-default) t12-medium'
              onPress={() => actions.onAddCondition(groupSelectedIds)}
            >
              Add condition
            </RACButton>
            <span className='h-3 w-px bg-(--border-neutral-light)' aria-hidden='true' />
            <div className='flex items-center gap-2'>
              <PanelIconButton
                Icon={SquareAsterisk}
                label='Mark as required'
                tooltip='Mark as required'
                onPress={() => actions.onMarkRequired(groupSelectedIds)}
              />
              <PanelIconButton
                Icon={Copy}
                label='Copy selected options'
                tooltip='Duplicate'
                onPress={() => actions.onCopySelected(groupSelectedIds)}
              />
              <PanelIconButton
                Icon={Trash}
                label='Remove selected options'
                tooltip='Remove'
                onPress={() => actions.onRequestRemove(groupSelectedIds)}
              />
            </div>
          </div>
        </div>
      );
    }
    return (
      <div className='flex items-center gap-2'>
        <Checkbox
          isSelected={false}
          onChange={() => actions.onTogglePage(allIds)}
          aria-label='Select all options'
        />
        <span className='text-(--content-neutral-medium) t12-semibold'>
          {allOptions.length} added
        </span>
      </div>
    );
  };

  return (
    <>
      <div className='flex h-14 shrink-0 items-center px-4'>{renderStatus()}</div>
      <DndContext
        sensors={sensors}
        modifiers={OPTION_SORT_MODIFIERS}
        collisionDetection={closestCenter}
        onDragEnd={handleDragEnd}
      >
        <SortableContext
          items={options.map((option) => option.id)}
          strategy={verticalListSortingStrategy}
        >
          <div
            className={classNames(
              'flex flex-col px-4 pb-4',
              isPage ? 'gap-3' : 'min-h-0 flex-1 gap-4 overflow-y-auto',
            )}
          >
            {options.map((option) => (
              <OptionRow
                key={option.id}
                option={option}
                isSelected={selectedIds.has(option.id)}
                onPress={() => actions.onOpenOption(option.id)}
                onToggle={(isSelected) => actions.onToggleOption(option.id, isSelected)}
                onCopy={() => actions.onCopyOption(option.id)}
                onRemove={() => actions.onRemoveOption(option.id)}
                onHoverChange={(isHovered) => actions.onHoverOption(isHovered ? option.id : null)}
              />
            ))}
          </div>
        </SortableContext>
      </DndContext>
    </>
  );
}
