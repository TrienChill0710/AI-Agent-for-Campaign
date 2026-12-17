'use client';

import { closestCenter, DndContext, type DragEndEvent } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { Search, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import NoResult from '@/assets/images/common/no-result.svg';
import SearchField from '@/components/system/SearchField/SearchField';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import type { CampaignOption } from '@makeit-pod/core/personalization/options/types';
import OptionGroupBody from './OptionGroupBody';
import OptionPageGroup from './OptionPageGroup';
import PanelEmptyState from './PanelEmptyState';
import PanelIconButton from './PanelIconButton';
import RemoveOptionsDialog from './RemoveOptionsDialog';
import type { OptionGroupActions, OptionPageView } from './types';
import { OPTION_SORT_MODIFIERS, useOptionSortSensors } from './useOptionSortSensors';

export interface OptionPageGroupData {
  page: OptionPageView;
  options: CampaignOption[];
}

interface OptionListPanelProps {
  groups: OptionPageGroupData[];
  isMultiPage: boolean;
  selectedIds: ReadonlySet<string>;
  collapsedPageIds: ReadonlySet<number>;
  onTogglePageCollapsed: (pageId: number) => void;
  actions: Omit<OptionGroupActions, 'onRequestRemove'> & {
    onRemoveSelected: (ids: ReadonlySet<string>) => void;
    onReorderPages: (from: number, to: number) => void;
  };
}

export default function OptionListPanel({
  groups,
  isMultiPage,
  selectedIds,
  collapsedPageIds,
  onTogglePageCollapsed,
  actions,
}: OptionListPanelProps) {
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [removeIds, setRemoveIds] = useState<ReadonlySet<string> | null>(null);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search, 300);
  const query = debouncedSearch.trim().toLowerCase();

  const filteredGroups = useMemo(
    () =>
      groups
        .map((group) => ({
          ...group,
          filtered: query
            ? group.options.filter((option) => option.label.toLowerCase().includes(query))
            : group.options,
        }))
        .filter((group) => !isMultiPage || !query || group.filtered.length > 0),
    [groups, isMultiPage, query],
  );

  const sensors = useOptionSortSensors();

  const handlePageDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    const from = groups.findIndex((group) => group.page.id === active.id);
    const to = groups.findIndex((group) => group.page.id === over.id);
    if (from < 0 || to < 0) return;
    actions.onReorderPages(from, to);
  };

  const closeSearch = () => {
    setIsSearchOpen(false);
    setSearch('');
  };

  const confirmRemove = () => {
    if (removeIds) actions.onRemoveSelected(removeIds);
    setRemoveIds(null);
  };

  const groupActions: OptionGroupActions = { ...actions, onRequestRemove: setRemoveIds };

  const renderBody = () => {
    const hasOptions = groups.some((group) => group.options.length > 0);
    if (query && hasOptions && filteredGroups.every((group) => group.filtered.length === 0)) {
      return (
        <PanelEmptyState
          icon={<NoResult className='height-88 width-88 shrink-0' viewBox='0 0 148 170' />}
          title='No result'
        />
      );
    }
    if (!isMultiPage) {
      const group = filteredGroups[0];
      return (
        <OptionGroupBody
          options={group?.filtered ?? []}
          allOptions={group?.options ?? []}
          selectedIds={selectedIds}
          query={query}
          isPage={false}
          actions={groupActions}
        />
      );
    }
    return (
      <DndContext
        sensors={sensors}
        modifiers={OPTION_SORT_MODIFIERS}
        collisionDetection={closestCenter}
        onDragEnd={handlePageDragEnd}
      >
        <SortableContext
          items={groups.map((group) => group.page.id)}
          strategy={verticalListSortingStrategy}
        >
          <div className='flex min-h-0 flex-1 flex-col overflow-y-auto'>
            {filteredGroups.map((group) => (
              <OptionPageGroup
                key={group.page.id}
                page={group.page}
                options={group.filtered}
                allOptions={group.options}
                selectedIds={selectedIds}
                query={query}
                isCollapsed={collapsedPageIds.has(group.page.id)}
                onToggleCollapsed={() => onTogglePageCollapsed(group.page.id)}
                actions={groupActions}
              />
            ))}
          </div>
        </SortableContext>
      </DndContext>
    );
  };

  return (
    <div className='flex h-full min-h-0 flex-col'>
      <div className='flex shrink-0 items-center gap-2 border-b border-(--border-neutral-light) py-4 pr-3 pl-4'>
        {isSearchOpen ? (
          <>
            <SearchField
              autoFocus
              value={search}
              onChange={setSearch}
              placeholder='Find options...'
              className='min-w-0 flex-1'
            />
            <PanelIconButton Icon={X} label='Close search' onPress={closeSearch} />
          </>
        ) : (
          <>
            <h3 className='min-w-0 flex-1 truncate text-(--content-neutral-medium) t14-semibold'>
              Option
            </h3>
            <PanelIconButton
              Icon={Search}
              label='Search options'
              onPress={() => setIsSearchOpen(true)}
            />
          </>
        )}
      </div>
      {renderBody()}
      <RemoveOptionsDialog
        isOpen={removeIds !== null}
        onClose={() => setRemoveIds(null)}
        onConfirm={confirmRemove}
      />
    </div>
  );
}
