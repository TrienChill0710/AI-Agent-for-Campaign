import { API_PATHS } from '@/constants/api.constant';
import { client } from '@/lib/api/client.gen';
import type { OffsetPagination } from '@/types/api.types';
import type {
  AddCollectionTagsBody,
  CollectionListResponse,
  CollectionRecord,
  CreateCollectionBody,
  CollectionSearchMatches,
  CollectionSearchResponse,
  CollectionResponse,
  CreateCollectionResponse,
  LibraryOrderDirection,
  ReorderCollectionBody,
  TagListResponse,
  TagRecord,
  UpdateCollectionBody,
} from '@/types/library.types';
import { withCssColorCodes } from '@/utils/colorCodes.util';

export interface FetchCollectionsParams {
  libraryId: number | string;
  page?: number;
  limit?: number;
  orderBy?: string;
  orderDirection?: LibraryOrderDirection;
  search?: string;
}

export interface FetchCollectionsResult {
  collections: CollectionRecord[];
  pagination: OffsetPagination;
}

/** `limit` maxes out at 100 per the API contract. */
export const fetchCollections = async ({
  libraryId,
  page = 1,
  limit = 10,
  orderBy,
  orderDirection,
  search,
}: FetchCollectionsParams): Promise<FetchCollectionsResult> => {
  const { data, error } = await client.get<CollectionListResponse>({
    url: API_PATHS.collections,
    path: { libraryId: Number(libraryId) },
    query: {
      page,
      limit,
      ...(orderBy ? { orderBy } : {}),
      ...(orderDirection ? { orderDirection } : {}),
      ...(search ? { search } : {}),
    },
  });

  if (error) {
    throw error;
  }

  const payload = (data as CollectionListResponse).data;
  return { collections: payload.data.map(withCssColorCodes), pagination: payload.pagination };
};

export const createCollection = async (
  libraryId: number | string,
  body: CreateCollectionBody = {},
): Promise<CollectionRecord> => {
  const { data, error } = await client.post<CreateCollectionResponse>({
    url: API_PATHS.collectionCreate,
    path: { libraryId: Number(libraryId) },
    body,
  });

  if (error) {
    throw error;
  }

  return withCssColorCodes((data as CreateCollectionResponse).data.collection);
};

/** Searches collections and items inside one library; `text` is required. */
export const searchCollections = async (
  libraryId: number | string,
  text: string,
): Promise<CollectionSearchMatches> => {
  const { data, error } = await client.get<CollectionSearchResponse>({
    url: API_PATHS.collectionSearch,
    path: { libraryId: Number(libraryId) },
    query: { text },
  });

  if (error) {
    throw error;
  }

  return (data as CollectionSearchResponse).data;
};

/** Copies the collection with every item inside it. */
export const duplicateCollection = async (
  libraryId: number | string,
  id: number | string,
): Promise<CollectionRecord> => {
  const { data, error } = await client.post<CollectionResponse>({
    url: API_PATHS.collectionDuplicate,
    path: { libraryId: Number(libraryId), id: Number(id) },
  });

  if (error) {
    throw error;
  }

  return withCssColorCodes((data as CollectionResponse).data);
};

export const fetchCollection = async (
  libraryId: number | string,
  id: number | string,
): Promise<CollectionRecord> => {
  const { data, error } = await client.get<CollectionResponse>({
    url: API_PATHS.collectionDetail,
    path: { libraryId: Number(libraryId), id: Number(id) },
  });

  if (error) {
    throw error;
  }

  return withCssColorCodes((data as CollectionResponse).data);
};

export const updateCollection = async (
  libraryId: number | string,
  id: number | string,
  body: UpdateCollectionBody,
): Promise<CollectionRecord> => {
  const { data, error } = await client.put<CollectionResponse>({
    url: API_PATHS.collectionUpdate,
    path: { libraryId: Number(libraryId), id: Number(id) },
    body,
  });

  if (error) {
    throw error;
  }

  return withCssColorCodes((data as CollectionResponse).data);
};

/** Returns 200 with an empty body, so read it as text rather than JSON. */
export const deleteCollection = async (
  libraryId: number | string,
  id: number | string,
): Promise<void> => {
  const { error } = await client.delete({
    url: API_PATHS.collectionDelete,
    path: { libraryId: Number(libraryId), id: Number(id) },
    parseAs: 'text',
  });

  if (error) {
    throw error;
  }
};

export const reorderCollection = async (
  libraryId: number | string,
  body: ReorderCollectionBody,
): Promise<CollectionRecord> => {
  const { data, error } = await client.patch<CollectionResponse>({
    url: API_PATHS.collectionReorder,
    path: { libraryId: String(libraryId) },
    body,
  });

  if (error) {
    throw error;
  }

  return withCssColorCodes((data as CollectionResponse).data);
};

export const addCollectionTags = async (
  libraryId: number | string,
  id: number | string,
  body: AddCollectionTagsBody,
): Promise<TagRecord[]> => {
  const { data, error } = await client.post<TagListResponse>({
    url: API_PATHS.collectionAddTags,
    path: { libraryId: Number(libraryId), id: Number(id) },
    body,
  });

  if (error) {
    throw error;
  }

  return (data as TagListResponse).data;
};
