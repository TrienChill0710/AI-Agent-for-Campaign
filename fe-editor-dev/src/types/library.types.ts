import type { OffsetPagination } from '@/types/api.types';

export type AssetType = 'clipart' | 'font' | 'pattern' | 'vector' | 'color';

export interface MediaRecord {
  id: number;
  fileUrl: string;
  fileName: string;
  mimeType: string;
  fileSize: number;
}

/** Offsets are shares of the editor's frame side. */
export interface ThumbnailCropRecord {
  zoom: number;
  x: number;
  y: number;
}

/** Kept beside a thumbnail so "Change thumbnail" reopens on the uncropped picture. */
export interface ThumbnailSourceFields {
  thumbnailSourceMedia?: MediaRecord | null;
  thumbnailCrop?: ThumbnailCropRecord | null;
}

/** What saving a thumbnail sends; a field left out keeps its value, null clears it. */
export interface ThumbnailSaveFields {
  thumbnailMediaId?: number | null;
  thumbnailSourceMediaId?: number | null;
  thumbnailCrop?: ThumbnailCropRecord | null;
}

export interface LibraryRecord {
  id: number;
  shopId: number;
  name: string;
  assetType: AssetType;
  collectionsCount: number;
  itemsCount: number;
  previewItems: MediaRecord[];
  /** Colour libraries only: the first five codes of each of the first three collections. */
  colorCodes?: string[][];
  collections?: CollectionRecord[];
  createdAt: string;
  updatedAt: string;
}

export interface LibraryResponse {
  data: LibraryRecord;
  message: string;
  timestamp: string;
}

export interface CreateLibraryBody {
  name: string;
  type: AssetType;
}

export type LibraryOrderDirection = 'ASC' | 'DESC';

export type LibraryPagination = OffsetPagination;

export interface LibraryListResponse {
  data: {
    data: LibraryRecord[];
    pagination: LibraryPagination;
    timestamp: string;
  };
  message: string;
  timestamp: string;
}

export interface LibrarySearchItem {
  id: number;
  name: string;
  assetType: AssetType;
  collectionsCount: number;
  itemsCount: number;
  previewItems: MediaRecord[];
}

export interface CollectionSearchItem {
  id: number;
  name: string;
  libraryId: number;
  assetType: AssetType;
  itemsCount: number;
  previewItems: MediaRecord[];
}

export interface AssetItemSearchItem {
  id: number;
  name: string;
  assetType: AssetType;
  libraryId: number;
  libraryName: string;
  collectionId: number;
  collectionName: string;
  media?: MediaRecord | null;
  thumbnailMedia: MediaRecord | null;
  numericalOrder?: number;
  createdAt: string;
  updatedAt: string;
}

export interface LibrarySearchMatches {
  libraries: LibrarySearchItem[];
  collections: CollectionSearchItem[];
  items: AssetItemSearchItem[];
}

export interface LibrarySearchResponse {
  data: LibrarySearchMatches;
  message: string;
  timestamp: string;
}

export interface TagRecord {
  id: number;
  name: string;
}

export interface ClipartRecord extends ThumbnailSourceFields {
  id: number;
  name: string;
  assetType: AssetType;
  libraryId?: number;
  collectionId: number;
  media: MediaRecord;
  thumbnailMedia: MediaRecord | null;
  numericalOrder?: number;
  createdAt: string;
  updatedAt: string;
}

export interface CollectionRecord extends ThumbnailSourceFields {
  id: number;
  name: string;
  libraryId: number;
  assetType?: AssetType;
  itemsCount: number;
  previewItems: MediaRecord[];
  /** Colour collections only: the palette's first five codes. */
  colorCodes?: string[];
  /** The picture picked through "Change thumbnail" (EPIC-13 US-13P). */
  thumbnailMedia?: MediaRecord | null;
  numericalOrder?: number;
  /** Only the detail endpoint fills this in. */
  cliparts?: ClipartRecord[];
  tags?: TagRecord[];
  createdAt: string;
  updatedAt: string;
}

export interface UpdateLibraryBody {
  name?: string;
}

export interface CreateCollectionBody {
  name?: string;
}

export interface CreateCollectionResponse {
  data: { collection: CollectionRecord };
  message: string;
  timestamp: string;
}

export interface CollectionListResponse {
  data: {
    data: CollectionRecord[];
    pagination: OffsetPagination;
    timestamp: string;
  };
  message: string;
  timestamp: string;
}

export interface CollectionSearchMatches {
  collections: CollectionSearchItem[];
  items: AssetItemSearchItem[];
}

export interface CollectionSearchResponse {
  data: CollectionSearchMatches;
  message: string;
  timestamp: string;
}

export interface CollectionResponse {
  data: CollectionRecord;
  message: string;
  timestamp: string;
}

export interface UpdateCollectionBody extends ThumbnailSaveFields {
  name?: string;
}

/**
 * Neighbours of the dropped collection: the API works out the new order from
 * the ids and orders on each side, so only `collectionId` is required.
 */
export interface ReorderCollectionBody {
  collectionId: number;
  prevId?: number;
  prevOrder?: number;
  nextId?: number;
  nextOrder?: number;
}

/**
 * Assigns the whole tag set: pass every tag the collection should keep.
 * `tagName` creates a tag when it does not exist yet, then assigns it too.
 */
export interface AddCollectionTagsBody {
  tagIds?: number[];
  tagName?: string;
}

export interface TagListResponse {
  data: TagRecord[];
  message: string;
  timestamp: string;
}

export interface CreateTagBody {
  name: string;
}

export interface UpdateTagBody {
  name?: string;
}

export interface TagResponse {
  data: TagRecord;
  message: string;
  timestamp: string;
}

export interface TagPageResponse {
  data: {
    data: TagRecord[];
    pagination: OffsetPagination;
    timestamp: string;
  };
  message: string;
  timestamp: string;
}

export interface CreateClipartItem {
  name: string;
  mediaId: number;
  thumbnailMediaId?: number;
}

export interface ClipartListResponse {
  data: ClipartRecord[];
  message: string;
  timestamp: string;
}

export interface ClipartPageResponse {
  data: {
    data: ClipartRecord[];
    pagination: OffsetPagination;
    timestamp: string;
  };
  message: string;
  timestamp: string;
}

export interface ClipartSearchResponse {
  data: { cliparts: ClipartRecord[] };
  message: string;
  timestamp: string;
}

export interface ClipartResponse {
  data: ClipartRecord;
  message: string;
  timestamp: string;
}

export interface UpdateClipartBody extends ThumbnailSaveFields {
  name?: string;
}

export interface ReorderClipartBody {
  clipartId: number;
  prevId?: number;
  prevOrder?: number;
  nextId?: number;
  nextOrder?: number;
}
