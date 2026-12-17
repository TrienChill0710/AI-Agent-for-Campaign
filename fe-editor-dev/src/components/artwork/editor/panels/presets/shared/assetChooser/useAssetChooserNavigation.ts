'use client';

import { useState } from 'react';
import type { ChooserLocation, NamedRef } from '@makeit-pod/core/personalization/library';
import { useLibrary } from '@/hooks/artwork/editor/useImagePresetLibraryData';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';

export type ChooserSearchFilter = 'all' | 'library' | 'collection' | 'item';

export function useAssetChooserNavigation(initial?: ChooserLocation) {
  const [query, setQuery] = useState('');
  const debouncedQuery = useDebouncedValue(query, 300);
  const keyword = query.trim() ? debouncedQuery.trim() : '';
  const [filter, setFilter] = useState<ChooserSearchFilter>('all');
  const [library, setLibrary] = useState<NamedRef | null>(initial?.library ?? null);
  const [collection, setCollection] = useState<NamedRef | null>(initial?.collection ?? null);
  const libraryQuery = useLibrary(library && !library.name ? library.id : null);
  const libraryName = libraryQuery.data?.name ?? library?.name ?? '';

  const openLibrary = (next: NamedRef) => {
    setLibrary(next);
    setCollection(null);
    setQuery('');
  };

  const openCollection = (libraryId: number, next: NamedRef) => {
    setLibrary((current) => (current?.id === libraryId ? current : { id: libraryId, name: '' }));
    setCollection(next);
    setQuery('');
  };

  const goBack = () => {
    if (collection) setCollection(null);
    else setLibrary(null);
    setQuery('');
  };

  return {
    query,
    setQuery,
    keyword,
    filter,
    setFilter,
    library,
    collection,
    libraryName,
    openLibrary,
    openCollection,
    goBack,
  };
}
