import type { OffsetPagination } from '@/types/api.types';
import type { LibraryOrderDirection, MediaRecord, TagRecord } from '@/types/library.types';

export interface CharacterFolderRecord {
  id: number;
  shopId: number;
  type: 'FOLDER';
  name: string;
  characterCount: number;
  previewItems: MediaRecord[];
  tags: TagRecord[];
  createdAt: string;
  updatedAt: string;
}

export interface CharacterRecord {
  id: number;
  shopId: number;
  folderId: number | null;
  type: 'CHARACTER';
  name: string;
  format: string;
  media: MediaRecord;
  thumbnailMedia: MediaRecord | null;
  tags: TagRecord[];
  createdAt: string;
  updatedAt: string;
}

export type CharacterListEntry = CharacterFolderRecord | CharacterRecord;

export type CharacterListType = 'ALL' | 'FOLDER' | 'CHARACTER';

export interface CharacterListParams {
  type?: CharacterListType;
  search?: string;
  page?: number;
  limit?: number;
  orderBy?: string;
  orderDirection?: LibraryOrderDirection;
}

export interface CharacterPage<T> {
  items: T[];
  pagination: OffsetPagination;
}

export interface CharacterPageResponse<T> {
  data: { data: T[]; pagination: OffsetPagination; timestamp: string };
  message: string;
  timestamp: string;
}

export interface CharacterResponse<T> {
  data: T;
  message: string;
  timestamp: string;
}

export interface CreateCharacterItem {
  name: string;
  mediaId: number;
  thumbnailMediaId?: number | null;
}

export interface CreateCharactersBody {
  folderId?: number | null;
  characters: CreateCharacterItem[];
}

export interface UpdateCharacterBody {
  name?: string;
  thumbnailMediaId?: number | null;
}

export interface CharacterTagsBody {
  tagIds?: number[];
  tagName?: string;
}

export interface CharacterItem {
  id: number;
  recordId: number;
  name: string;
  kind: 'folder' | 'artwork';
  imageUrl?: string;
  previews?: string[];
  artworkCount?: number;
  folderId?: number | null;
  tags?: TagRecord[];
  createdAt?: string;
  updatedAt?: string;
}

export interface CharacterMatches {
  folders: Array<{ folder: CharacterItem; artworkCount: number }>;
  artworks: Array<{ artwork: CharacterItem; folderId?: number }>;
  isLoading?: boolean;
  isError?: boolean;
}

export interface CharacterRunCopy {
  error?: string;
  success?: [title: string, description?: string]; // design-allow-arbitrary: TS tuple type, not a Tailwind class
}
