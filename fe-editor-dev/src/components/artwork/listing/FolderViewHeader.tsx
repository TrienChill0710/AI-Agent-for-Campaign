'use client';

import { ChevronRight } from 'lucide-react';
import Breadcrumbs, { BreadcrumbItem } from '@/components/system/Breadcrumbs/Breadcrumbs';
import { routesConstant } from '@/constants/router.constant';
import type { FilterKey, SortKey } from '@/types/artwork.types';
import ArtworkToolbar from './ArtworkToolbar';

interface FolderViewHeaderProps {
  folderTitle: string;
  searchText: string;
  sortBy: SortKey;
  filterBy: FilterKey;
  onSearchChange: (value: string) => void;
  onSearchSubmit: (value: string) => void;
  onSearchClear: () => void;
  onSortChange: (value: SortKey) => void;
  onFilterChange: (value: FilterKey) => void;
}

export default function FolderViewHeader({
  folderTitle,
  searchText,
  sortBy,
  filterBy,
  onSearchChange,
  onSearchSubmit,
  onSearchClear,
  onSortChange,
  onFilterChange,
}: FolderViewHeaderProps) {
  return (
    <div className='flex flex-col gap-6 px-6 pb-3 pt-6'>
      <Breadcrumbs className='[&_li]:gap-2!'>
        <BreadcrumbItem href={routesConstant.artwork} separator={<ChevronRight size={16} />}>
          Artwork
        </BreadcrumbItem>
        <BreadcrumbItem>{folderTitle}</BreadcrumbItem>
      </Breadcrumbs>
      <ArtworkToolbar
        searchText={searchText}
        sortBy={sortBy}
        filterBy={filterBy}
        onSearchChange={onSearchChange}
        onSearchSubmit={onSearchSubmit}
        onSearchClear={onSearchClear}
        onSortChange={onSortChange}
        onFilterChange={onFilterChange}
      />
    </div>
  );
}
