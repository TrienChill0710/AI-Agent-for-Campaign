'use client';

import {
  CollectionFilesSearchThumbnail,
  LibraryFilesSearchThumbnail,
} from '@/components/assets/FirstItemFilesPreview';
import { useState } from 'react';
import AssetSearch, {
  CollectionThumbnail,
  FolderThumbnail,
  ItemThumbnail,
} from '@/components/assets/AssetSearch';
import { useLibrarySearch } from '@/hooks/library/useLibrarySearch';
import type { AssetType } from '@/types/library.types';
import { withCount } from '@/utils/assetSearch.util';
import { mediaUrls, searchItemImageUrl } from '@/utils/libraryAsset.util';

export type LibrarySearchResultType = 'library' | 'collection' | 'clipart';

export interface LibrarySearchItem {
  name: string;
  imageUrl?: string;
  libraryId?: number;
  collectionId?: number;
}

interface LibrarySearchProps {
  placeholder?: string;
  className?: string;
  assetType?: AssetType;
  onSelect?: (type: LibrarySearchResultType, id: string, item: LibrarySearchItem) => void;
  onSubmit?: (query: string) => void;
}

/** Search across clipart libraries, their collections and cliparts, grouped by kind. */
export default function LibrarySearch({
  placeholder,
  className,
  assetType = 'clipart',
  onSelect,
  onSubmit,
}: LibrarySearchProps) {
  const [query, setQuery] = useState('');
  const { matches, isLoading, isError } = useLibrarySearch(assetType, query);

  return (
    <AssetSearch
      placeholder={placeholder}
      className={className}
      isLoading={isLoading}
      isError={isError}
      onSubmit={onSubmit}
      onQueryChange={setQuery}
      groups={[
        {
          title: 'Libraries',
          results: matches.libraries.map((library) => ({
            key: `library-${library.id}`,
            name: library.name,
            detail: `${withCount(library.collectionsCount, 'collection')} - ${withCount(library.itemsCount, 'clipart')}`,
            thumbnail:
              assetType === 'clipart' ? (
                <LibraryFilesSearchThumbnail type='clipart' libraryId={library.id} />
              ) : (
                <FolderThumbnail previews={mediaUrls(library.previewItems)} />
              ),
            onSelect: () => onSelect?.('library', String(library.id), { name: library.name }),
          })),
        },
        {
          title: 'Collections',
          results: matches.collections.map((collection) => ({
            key: `collection-${collection.id}`,
            name: collection.name,
            detail: withCount(collection.itemsCount, 'clipart'),
            thumbnail:
              assetType === 'clipart' ? (
                <CollectionFilesSearchThumbnail
                  type='clipart'
                  libraryId={collection.libraryId}
                  collectionId={collection.id}
                />
              ) : (
                <CollectionThumbnail previews={mediaUrls(collection.previewItems).slice(0, 1)} />
              ),
            onSelect: () =>
              onSelect?.('collection', String(collection.id), {
                name: collection.name,
                libraryId: collection.libraryId,
              }),
          })),
        },
        {
          title: 'Cliparts',
          results: matches.items.map((item) => ({
            key: `clipart-${item.id}`,
            name: item.name,
            detail: item.collectionName,
            thumbnail: <ItemThumbnail image={searchItemImageUrl(item)} />,
            onSelect: () =>
              onSelect?.('clipart', String(item.id), {
                name: item.name,
                imageUrl: searchItemImageUrl(item),
                libraryId: item.libraryId,
                collectionId: item.collectionId,
              }),
          })),
        },
      ]}
    />
  );
}
