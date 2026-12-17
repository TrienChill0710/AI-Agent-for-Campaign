'use client';

import {
  LibrarySortSelect,
  LibraryTypeFilterSelect,
} from '@/components/artwork/LibraryListSelects';
import SearchField from '@/components/system/SearchField/SearchField';
import { SORT_OPTIONS } from '@/constants/artwork.constants';
import type { FilterKey, SortKey } from '@/types/artwork.types';

type FilterOption<F extends string> = { key: F; label: string };

/**
 * Search + "Sort by" + "Type:" header shared by the artwork listing and the
 * editor's Manage object modal; each passes its own type filter options.
 */
interface ArtworkToolbarProps<F extends string> {
  searchText: string;
  sortBy: SortKey;
  filterBy?: F;
  /** Type filter options; the "Type:" select is hidden without them. */
  filterOptions?: ReadonlyArray<FilterOption<F>>;
  /** Noun used in the selects' aria-labels. */
  itemNoun?: string;
  searchPlaceholder?: string;
  sortOptions?: ReadonlyArray<FilterOption<SortKey>>;
  onSearchChange: (value: string) => void;
  onSearchSubmit?: (value: string) => void;
  onSearchClear: () => void;
  onSortChange: (value: SortKey) => void;
  onFilterChange?: (value: F) => void;
}

export const ARTWORK_FILTER_OPTIONS: ReadonlyArray<FilterOption<FilterKey>> = [
  { key: 'all', label: 'All' },
  { key: 'project', label: 'Project' },
  { key: 'folder', label: 'Folder' },
];

const SORT_VALUE_LABELS: Record<Exclude<SortKey, 'none'>, string> = {
  alphabetical_asc: 'A-Z',
  alphabetical_desc: 'Z-A',
  date_created: 'Created',
  last_viewed: 'Viewed',
};

export default function ArtworkToolbar<F extends string>({
  searchText,
  sortBy,
  filterBy,
  filterOptions,
  itemNoun = 'artwork',
  searchPlaceholder = 'Search by name...',
  sortOptions = SORT_OPTIONS,
  onSearchChange,
  onSearchSubmit,
  onSearchClear,
  onSortChange,
  onFilterChange,
}: ArtworkToolbarProps<F>) {
  return (
    <div className='flex flex-col gap-4 md:flex-row md:items-center'>
      <SearchField
        className='w-full md:w-[328px]!' // design-allow-arbitrary: 328px search field width on desktop
        placeholder={searchPlaceholder}
        value={searchText}
        onChange={onSearchChange}
        onSubmit={onSearchSubmit}
        onClear={onSearchClear}
      />
      <LibrarySortSelect
        className='min-w-[114px]! w-full! md:w-auto!' // design-allow-arbitrary: 114px sort select min-width
        aria-label={`Sort ${itemNoun}`}
        value={sortBy}
        options={sortOptions}
        valueLabels={SORT_VALUE_LABELS}
        onChange={onSortChange}
      />
      {filterOptions && filterBy !== undefined && onFilterChange && (
        <LibraryTypeFilterSelect
          className='min-w-[97px]! w-full! md:ml-auto md:w-auto!' // design-allow-arbitrary: 97px filter select min-width
          aria-label={`Filter ${itemNoun} type`}
          value={filterBy}
          options={filterOptions}
          onChange={onFilterChange}
        />
      )}
    </div>
  );
}
