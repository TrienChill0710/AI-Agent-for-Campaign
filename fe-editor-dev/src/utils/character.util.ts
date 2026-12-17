import type { CharacterItem, CharacterListEntry } from '@/types/character.types';
import { mediaUrls } from '@/utils/libraryAsset.util';

export const toCharacterItem = (entry: CharacterListEntry): CharacterItem =>
  entry.type === 'FOLDER'
    ? {
        id: -entry.id,
        recordId: entry.id,
        name: entry.name,
        kind: 'folder',
        previews: mediaUrls(entry.previewItems),
        artworkCount: entry.characterCount,
        tags: entry.tags,
        createdAt: entry.createdAt,
        updatedAt: entry.updatedAt,
      }
    : {
        id: entry.id,
        recordId: entry.id,
        name: entry.name,
        kind: 'artwork',
        imageUrl: entry.media.fileUrl,
        folderId: entry.folderId,
        tags: entry.tags,
        createdAt: entry.createdAt,
        updatedAt: entry.updatedAt,
      };
