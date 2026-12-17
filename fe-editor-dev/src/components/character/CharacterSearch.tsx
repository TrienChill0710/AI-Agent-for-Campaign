'use client';

import { useRouter } from 'next/navigation';
import AssetSearch, { FolderThumbnail, ItemThumbnail } from '@/components/assets/AssetSearch';
import { routesConstant } from '@/constants/router.constant';
import type { CharacterItem, CharacterMatches } from '@/types/character.types';
import { withCount } from '@/utils/assetSearch.util';

interface CharacterSearchProps {
  placeholder?: string;
  className?: string;
  matches: CharacterMatches;
  onQueryChange: (query: string) => void;
  onSelectRootCharacter?: (character: CharacterItem) => void;
}

export default function CharacterSearch({
  placeholder,
  className,
  matches,
  onQueryChange,
  onSelectRootCharacter,
}: CharacterSearchProps) {
  const router = useRouter();

  return (
    <AssetSearch
      placeholder={placeholder}
      className={className}
      onQueryChange={onQueryChange}
      isLoading={matches.isLoading}
      isError={matches.isError}
      groups={[
        {
          title: 'Libraries',
          results: matches.folders.map(({ folder, artworkCount }) => ({
            key: `folder-${folder.id}`,
            name: folder.name,
            detail: withCount(artworkCount, 'character'),
            thumbnail: <FolderThumbnail previews={folder.previews} fit='cover' />,
            onSelect: () => router.push(routesConstant.characterFolder(folder.recordId)),
          })),
        },
        {
          title: 'Characters',
          results: matches.artworks.map(({ artwork, folderId }) => ({
            key: `artwork-${artwork.id}`,
            name: artwork.name,
            thumbnail: <ItemThumbnail image={artwork.imageUrl} fit='cover' />,
            onSelect:
              folderId === undefined
                ? onSelectRootCharacter && (() => onSelectRootCharacter(artwork))
                : () => router.push(routesConstant.characterFolder(folderId)),
          })),
        },
      ]}
    />
  );
}
