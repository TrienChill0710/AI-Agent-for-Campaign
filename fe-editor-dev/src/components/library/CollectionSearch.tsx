'use client';

import { CollectionFilesSearchThumbnail } from '@/components/assets/FirstItemFilesPreview';
import { useState } from 'react';
import AssetSearch, { ItemThumbnail } from '@/components/assets/AssetSearch';
import { useCollectionSearch } from '@/hooks/collection/useCollectionSearch';
import { withCount } from '@/utils/assetSearch.util';
import { searchItemImageUrl } from '@/utils/libraryAsset.util';

export type CollectionSearchResultType = 'collection' | 'clipart';

interface CollectionSearchProps {
  libraryId: number | string;
  placeholder?: string;
  className?: string;
  onSelect?: (type: CollectionSearchResultType, id: string, name: string) => void;
  onSubmit?: (query: string) => void;
}

/** Search the collections and cliparts of one library, grouped by kind. */
export default function CollectionSearch({
  libraryId,
  placeholder,
  className,
  onSelect,
  onSubmit,
}: CollectionSearchProps) {
  const [query, setQuery] = useState('');
  const { matches, isLoading, isError } = useCollectionSearch(libraryId, query);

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
          title: 'Collections',
          results: matches.collections.map((collection) => ({
            key: `collection-${collection.id}`,
            name: collection.name,
            detail: withCount(collection.itemsCount, 'clipart'),
            thumbnail: (
              <CollectionFilesSearchThumbnail
                type='clipart'
                libraryId={libraryId}
                collectionId={collection.id}
              />
            ),
            onSelect: () => onSelect?.('collection', String(collection.id), collection.name),
          })),
        },
        {
          title: 'Cliparts',
          results: matches.items.map((item) => ({
            key: `clipart-${item.id}`,
            name: item.name,
            detail: item.collectionName,
            thumbnail: <ItemThumbnail image={searchItemImageUrl(item)} />,
            onSelect: () => onSelect?.('clipart', String(item.id), item.name),
          })),
        },
      ]}
    />
  );
}
