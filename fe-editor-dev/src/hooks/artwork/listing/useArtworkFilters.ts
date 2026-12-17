'use client';

import { useEffect, useMemo, useRef } from 'react';
import type { ArtworkItem, FilterKey, SortKey } from '@/types/artwork.types';
import { isArtworkFolderItem } from '@/types/artwork.types';

interface UseArtworkFiltersParams {
  folderId?: string;
  currentFolderExists: boolean;
  topLevelItems: ArtworkItem[];
  folderItems: ArtworkItem[];
  getItemTitle: (item: ArtworkItem) => string;
  searchText: string;
  submittedSearchText: string;
  sortBy: SortKey;
  filterBy: FilterKey;
  setSearchText: (value: string) => void;
  setSubmittedSearchText: (value: string) => void;
  onLoadMore: () => void;
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
}

export function useArtworkFilters({
  folderId,
  currentFolderExists,
  topLevelItems,
  folderItems,
  getItemTitle,
  searchText,
  submittedSearchText,
  sortBy,
  filterBy,
  setSearchText,
  setSubmittedSearchText,
  onLoadMore,
  hasNextPage,
  isFetchingNextPage,
}: UseArtworkFiltersParams) {
  const loadMoreRef = useRef<HTMLDivElement>(null);

  const filteredItems = useMemo(() => {
    const source = folderId ? folderItems : topLevelItems;
    const normalized = submittedSearchText.trim().toLowerCase();

    let nextItems = source.filter((item) => {
      if (filterBy === 'project' && isArtworkFolderItem(item)) return false;
      if (filterBy === 'folder' && !isArtworkFolderItem(item)) return false;
      if (!normalized) return true;
      return getItemTitle(item).toLowerCase().includes(normalized);
    });

    if (sortBy === 'alphabetical_asc') {
      nextItems = [...nextItems].sort((a, b) => getItemTitle(a).localeCompare(getItemTitle(b)));
    }

    if (sortBy === 'alphabetical_desc') {
      nextItems = [...nextItems].sort((a, b) => getItemTitle(b).localeCompare(getItemTitle(a)));
    }

    return nextItems;
  }, [filterBy, folderId, folderItems, getItemTitle, sortBy, submittedSearchText, topLevelItems]);

  const hasSearchQuery = submittedSearchText.trim().length > 0;
  const isSearchEmpty = hasSearchQuery && filteredItems.length === 0;
  const isFolderEmpty = currentFolderExists && !hasSearchQuery && folderItems.length === 0;
  const isRootEmpty = !folderId && !hasSearchQuery && filteredItems.length === 0;

  const clearSearch = () => {
    setSearchText('');
    setSubmittedSearchText('');
  };

  useEffect(() => {
    if (!hasNextPage || isFetchingNextPage || !loadMoreRef.current) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries[0]?.isIntersecting || isFetchingNextPage) {
          return;
        }

        onLoadMore();
      },
      { rootMargin: '0px 0px 240px 0px', threshold: 0.1 },
    );

    observer.observe(loadMoreRef.current);

    return () => observer.disconnect();
  }, [hasNextPage, isFetchingNextPage, onLoadMore]);

  return {
    searchText,
    submittedSearchText,
    sortBy,
    filterBy,
    visibleItems: filteredItems,
    hasNextPage,
    isSearchEmpty,
    isFolderEmpty,
    isRootEmpty,
    isFetchingNextPage,
    loadMoreRef,
    clearSearch,
  };
}
