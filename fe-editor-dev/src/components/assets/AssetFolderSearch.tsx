'use client';

import {
  CollectionFilesSearchThumbnail,
  LibraryFilesSearchThumbnail,
} from '@/components/assets/FirstItemFilesPreview';
import type { FirstItemThumbnailType } from '@/hooks/assets/useFirstItemThumbnail';
import { useRouter } from 'next/navigation';
import type { AssetCollectionItem } from '@/components/assets/AssetCollectionCard';
import type { AssetFolderItem } from '@/components/assets/AssetFolderCard';
import type { AssetItem } from '@/components/assets/AssetItemCard';
import AssetSearch, {
  CollectionThumbnail,
  FolderThumbnail,
  ItemThumbnail,
} from '@/components/assets/AssetSearch';
import { type AssetFolderTreeMatches, withCount } from '@/utils/assetSearch.util';

interface AssetFolderSearchProps {
  type?: FirstItemThumbnailType;
  placeholder: string;
  className?: string;
  /** What a collection holds, singular, e.g. `font`. */
  itemNoun: string;
  /** Heading over matching items, e.g. `Fonts`. */
  itemsTitle: string;
  matches: AssetFolderTreeMatches<AssetFolderItem, AssetCollectionItem, AssetItem>;
  onQueryChange: (query: string) => void;
  onSubmit?: (query: string) => void;
  folderHref: (folderId: number) => string;
  collectionHref: (folderId: number, collectionId: number) => string;
  currentCollectionId?: number;
  currentCollectionName?: string;
  onSelectItem?: (item: AssetItem) => void;
}

/** Search for assets kept as libraries of collections of items, such as vectors and fonts. */
export default function AssetFolderSearch({
  type,
  placeholder,
  className,
  itemNoun,
  itemsTitle,
  matches,
  onQueryChange,
  onSubmit,
  folderHref,
  collectionHref,
  currentCollectionId,
  currentCollectionName,
  onSelectItem,
}: AssetFolderSearchProps) {
  const router = useRouter();

  return (
    <AssetSearch
      placeholder={placeholder}
      className={className}
      onSubmit={onSubmit}
      onQueryChange={onQueryChange}
      isLoading={matches.isLoading}
      isError={matches.isError}
      groups={[
        {
          title: 'Libraries',
          results: matches.folders.map(({ folder, collectionCount, itemCount }) => ({
            key: `folder-${folder.id}`,
            name: folder.name,
            detail: `${withCount(collectionCount, 'collection')} - ${withCount(itemCount, itemNoun)}`,
            thumbnail: type ? (
              <LibraryFilesSearchThumbnail type={type} libraryId={folder.id} fit={folder.fit} />
            ) : (
              <FolderThumbnail previews={folder.previews} tiles={folder.tiles} fit={folder.fit} />
            ),
            onSelect: () => router.push(folderHref(folder.id)),
          })),
        },
        {
          title: 'Collections',
          results: matches.collections.map(({ collection, folderId }) => ({
            key: `collection-${collection.id}`,
            name: collection.name,
            detail: collection.countLabel,
            thumbnail: type ? (
              <CollectionFilesSearchThumbnail
                type={type}
                libraryId={folderId}
                collectionId={collection.id}
                fit={collection.fit}
              />
            ) : (
              <CollectionThumbnail previews={collection.previews} fit={collection.fit} />
            ),
            onSelect: () => router.push(collectionHref(folderId, collection.id)),
          })),
        },
        {
          title: itemsTitle,
          // An item has no page of its own, so it opens the collection holding it.
          results: matches.items.map(({ item, folderId, collectionId, collectionName }) => ({
            key: `item-${item.id}`,
            name: item.name,
            detail:
              collectionName ??
              (collectionId === currentCollectionId ? currentCollectionName : undefined),
            thumbnail: <ItemThumbnail image={item.imageUrl} fit={item.fit} />,
            onSelect: () =>
              onSelectItem && collectionId === currentCollectionId
                ? onSelectItem(item)
                : router.push(collectionHref(folderId, collectionId)),
          })),
        },
      ]}
    />
  );
}
