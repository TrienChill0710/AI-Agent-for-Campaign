'use client';

import { Search, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import AllOptionsAdded from '@/assets/images/campaign/all_options_added.svg';
import NoResult from '@/assets/images/common/no-result.svg';
import SearchField from '@/components/system/SearchField/SearchField';
import SegmentedTab from '@/components/system/SegmentedTab/SegmentedTab';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import type { OptionType } from '@makeit-pod/core/personalization/options/types';
import type { DesignElement } from '@/types/campaign.types';
import AddElementGroup from './AddElementGroup';
import CustomOptionGrid from './CustomOptionGrid';
import { designElementRowKey } from '@/lib/campaign/campaignPageOrder';
import DesignElementRow from './DesignElementRow';
import PanelEmptyState from './PanelEmptyState';
import PanelIconButton from './PanelIconButton';
import type { OptionPageView } from './types';

type AddSource = 'element' | 'custom';

const ADD_SOURCE_ITEMS = [
  { id: 'element', label: 'From design element' },
  { id: 'custom', label: 'Custom' },
];

interface AddOptionPanelProps {
  elements: DesignElement[];
  pages: OptionPageView[];
  isMultiPage: boolean;
  collapsedPageIds: ReadonlySet<number>;
  onTogglePageCollapsed: (pageId: number) => void;
  onAddElement: (element: DesignElement) => void;
  onAddCustom: (type: OptionType) => void;
}

export default function AddOptionPanel({
  elements,
  pages,
  isMultiPage,
  collapsedPageIds,
  onTogglePageCollapsed,
  onAddElement,
  onAddCustom,
}: AddOptionPanelProps) {
  const [source, setSource] = useState<AddSource>('element');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search, 300);
  const query = debouncedSearch.trim().toLowerCase();

  const filteredElements = useMemo(
    () =>
      query ? elements.filter((element) => element.name.toLowerCase().includes(query)) : elements,
    [elements, query],
  );

  const closeSearch = () => {
    setIsSearchOpen(false);
    setSearch('');
  };

  const selectSource = (next: AddSource) => {
    setSource(next);
    closeSearch();
  };

  return (
    <div className='flex h-full min-h-0 flex-col'>
      <div className='shrink-0 border-b border-(--border-neutral-light)'>
        {isSearchOpen ? (
          <div className='flex items-center gap-2 py-4 pr-3 pl-4'>
            <SearchField
              autoFocus
              value={search}
              onChange={setSearch}
              placeholder='Find elements...'
              className='min-w-0 flex-1'
            />
            <PanelIconButton Icon={X} label='Close search' onPress={closeSearch} />
          </div>
        ) : (
          <>
            <div className='flex items-center gap-2 py-4 pr-3 pl-4'>
              <h3 className='min-w-0 flex-1 truncate text-(--content-neutral-medium) t14-semibold'>
                Add option
              </h3>
              {source === 'element' && (
                <PanelIconButton
                  Icon={Search}
                  label='Search elements'
                  onPress={() => setIsSearchOpen(true)}
                />
              )}
            </div>
            <div className='px-4 pb-4'>
              <SegmentedTab
                items={ADD_SOURCE_ITEMS}
                size='small'
                fullWidth
                selectedKey={source}
                onSelectionChange={(key) => selectSource(key as AddSource)}
                aria-label='Add option source'
              />
            </div>
          </>
        )}
      </div>

      {source === 'custom' ? (
        <div className='min-h-0 flex-1 overflow-y-auto'>
          <CustomOptionGrid onAdd={onAddCustom} />
        </div>
      ) : elements.length === 0 ? (
        <PanelEmptyState
          icon={<AllOptionsAdded aria-hidden='true' />}
          title="You've added all available options"
        />
      ) : query && filteredElements.length === 0 ? (
        <PanelEmptyState
          icon={<NoResult className='height-88 width-88 shrink-0' viewBox='0 0 148 170' />}
          title='No result'
        />
      ) : (
        <>
          <div className='flex shrink-0 items-center px-4 py-5'>
            <span className='text-(--content-neutral-strong) t12-semibold'>
              {query
                ? `${filteredElements.length} results`
                : `${elements.length} elements from your artwork`}
            </span>
          </div>
          {isMultiPage ? (
            <div className='flex min-h-0 flex-1 flex-col overflow-y-auto'>
              {pages.map((page) => (
                <AddElementGroup
                  key={page.id}
                  page={page}
                  elements={filteredElements.filter((element) => element.pageId === page.id)}
                  isCollapsed={collapsedPageIds.has(page.id)}
                  isExpandedBySearch={query !== ''}
                  onToggleCollapsed={() => onTogglePageCollapsed(page.id)}
                  onAddElement={onAddElement}
                />
              ))}
            </div>
          ) : (
            <div className='flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto px-2 pb-4'>
              {filteredElements.map((element) => (
                <DesignElementRow
                  key={designElementRowKey(element)}
                  element={element}
                  onAdd={() => onAddElement(element)}
                />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
