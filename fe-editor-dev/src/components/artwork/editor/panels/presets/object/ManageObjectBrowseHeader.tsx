'use client';

import type React from 'react';
import { ChevronRight } from 'lucide-react';
import ArtworkToolbar from '@/components/artwork/listing/ArtworkToolbar';
import Breadcrumbs, { BreadcrumbItem } from '@/components/system/Breadcrumbs/Breadcrumbs';
import { OBJECT_TYPE_FILTER_OPTIONS } from '@/constants/artworkObject.constants';
import type { ArtworkObjectFolder, ArtworkObjectTypeFilter } from '@/stores/artwork/objectStore';
import type { SortKey } from '@/types/artwork.types';

interface ManageObjectBrowseHeaderProps {
  /** The open folder, or null at the library root. */
  folder: ArtworkObjectFolder | null;
  search: string;
  sortBy: SortKey;
  typeFilter: ArtworkObjectTypeFilter;
  onBackToRoot: () => void;
  onSearchChange: (value: string) => void;
  onSortChange: (value: SortKey) => void;
  onFilterChange: (value: ArtworkObjectTypeFilter) => void;
}

/**
 * Manage modal toolbar, plus the "Object / {folder}" breadcrumb inside a folder
 * (same as the artwork listing's `FolderViewHeader`). A folder holds objects
 * only, so the type filter is hidden there.
 */
export default function ManageObjectBrowseHeader({
  folder,
  search,
  sortBy,
  typeFilter,
  onBackToRoot,
  onSearchChange,
  onSortChange,
  onFilterChange,
}: ManageObjectBrowseHeaderProps): React.ReactElement {
  return (
    <div className='flex flex-col gap-4 px-6 pt-6 pb-5'>
      {folder && (
        <Breadcrumbs className='[&_li]:gap-2!'>
          <BreadcrumbItem onClick={onBackToRoot} separator={<ChevronRight size={16} />}>
            Object
          </BreadcrumbItem>
          <BreadcrumbItem>{folder.name}</BreadcrumbItem>
        </Breadcrumbs>
      )}
      <ArtworkToolbar
        searchText={search}
        sortBy={sortBy}
        filterBy={typeFilter}
        filterOptions={folder ? undefined : OBJECT_TYPE_FILTER_OPTIONS}
        itemNoun='objects'
        onSearchChange={onSearchChange}
        onSearchClear={() => onSearchChange('')}
        onSortChange={onSortChange}
        onFilterChange={onFilterChange}
      />
    </div>
  );
}
