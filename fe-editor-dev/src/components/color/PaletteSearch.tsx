'use client';

import { useRouter } from 'next/navigation';
import type { AssetFolderItem } from '@/components/assets/AssetFolderCard';
import AssetSearch, { FolderThumbnail, PaletteThumbnail } from '@/components/assets/AssetSearch';
import { routesConstant } from '@/constants/router.constant';
import type { PaletteItem } from '@/interfaces/colorAsset.interface';
import { type AssetFolderTreeMatches, withCount } from '@/utils/assetSearch.util';

interface PaletteSearchProps {
  placeholder?: string;
  className?: string;
  matches: AssetFolderTreeMatches<AssetFolderItem, PaletteItem, never>;
  onQueryChange: (query: string) => void;
  onSubmit?: (query: string) => void;
}

/** Search for color libraries and the palettes inside them. */
export default function PaletteSearch({
  placeholder,
  className,
  matches,
  onQueryChange,
  onSubmit,
}: PaletteSearchProps) {
  const router = useRouter();

  return (
    <AssetSearch
      placeholder={placeholder}
      className={className}
      onQueryChange={onQueryChange}
      onSubmit={onSubmit}
      isLoading={matches.isLoading}
      isError={matches.isError}
      groups={[
        {
          title: 'Libraries',
          results: matches.folders.map(({ folder, collectionCount, itemCount }) => ({
            key: `folder-${folder.id}`,
            name: folder.name,
            detail: `${withCount(collectionCount, 'collection')} - ${withCount(itemCount, 'color')}`,
            thumbnail: <FolderThumbnail previews={folder.previews} tiles={folder.tiles} />,
            onSelect: () => router.push(routesConstant.colorDetail(folder.id)),
          })),
        },
        {
          title: 'Collections',
          results: matches.collections.map(({ collection: palette, folderId }) => ({
            key: `palette-${palette.id}`,
            name: palette.name,
            detail: withCount(palette.itemsCount ?? palette.colors.length, 'color'),
            thumbnail: <PaletteThumbnail colors={palette.colors} />,
            onSelect: () => router.push(routesConstant.paletteDetail(folderId, palette.id)),
          })),
        },
      ]}
    />
  );
}
