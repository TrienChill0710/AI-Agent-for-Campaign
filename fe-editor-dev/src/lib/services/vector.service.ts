import { API_PATHS } from '@/constants/api.constant';
import { client } from '@/lib/api/client.gen';
import type {
  CreateVectorItem,
  ElementItemListParams,
  ElementItemPage,
  ElementItemPageResponse,
  ElementItemResponse,
  ElementItemSearchResponse,
  ElementItemsResponse,
  ReorderVectorBody,
  UpdateVectorBody,
  VectorRecord,
} from '@/types/element.types';

type VectorPageResponse = ElementItemPageResponse<'vector'>;
type VectorListResponse = ElementItemsResponse<'vector'>;
type VectorSearchResponse = ElementItemSearchResponse<'vector'>;
type VectorResponse = ElementItemResponse<'vector'>;

/** `limit` maxes out at 100 per the API contract. */
export const fetchVectors = async ({
  libraryId,
  collectionId,
  page = 1,
  limit = 10,
  orderBy,
  orderDirection,
}: ElementItemListParams): Promise<ElementItemPage<'vector'>> => {
  const { data, error } = await client.get<VectorPageResponse>({
    url: API_PATHS.vectors,
    path: { libraryId: Number(libraryId), collectionId: Number(collectionId) },
    query: {
      page,
      limit,
      ...(orderBy ? { orderBy } : {}),
      ...(orderDirection ? { orderDirection } : {}),
    },
  });

  if (error) {
    throw error;
  }

  const payload = (data as VectorPageResponse).data;
  return { items: payload.data, pagination: payload.pagination };
};

/** Creates every vector in one request; each needs the media id of an uploaded file. */
export const createVectors = async (
  libraryId: number | string,
  collectionId: number | string,
  vectors: CreateVectorItem[],
): Promise<VectorRecord[]> => {
  const { data, error } = await client.post<VectorListResponse>({
    url: API_PATHS.vectorCreate,
    path: { libraryId: Number(libraryId), collectionId: Number(collectionId) },
    body: { vectors },
  });

  if (error) {
    throw error;
  }

  return (data as VectorListResponse).data;
};

export const searchVectors = async (
  libraryId: number | string,
  collectionId: number | string,
  text: string,
): Promise<VectorRecord[]> => {
  const { data, error } = await client.get<VectorSearchResponse>({
    url: API_PATHS.vectorSearch,
    path: { libraryId: Number(libraryId), collectionId: Number(collectionId) },
    query: { text },
  });

  if (error) {
    throw error;
  }

  return (data as VectorSearchResponse).data.vectors ?? [];
};

export const fetchVector = async (
  libraryId: number | string,
  collectionId: number | string,
  id: number | string,
): Promise<VectorRecord> => {
  const { data, error } = await client.get<VectorResponse>({
    url: API_PATHS.vectorDetail,
    path: { libraryId: Number(libraryId), collectionId: Number(collectionId), id: Number(id) },
  });

  if (error) {
    throw error;
  }

  return (data as VectorResponse).data;
};

export const updateVector = async (
  libraryId: number | string,
  collectionId: number | string,
  id: number | string,
  body: UpdateVectorBody,
): Promise<VectorRecord> => {
  const { data, error } = await client.put<VectorResponse>({
    url: API_PATHS.vectorUpdate,
    path: { libraryId: Number(libraryId), collectionId: Number(collectionId), id: Number(id) },
    body,
  });

  if (error) {
    throw error;
  }

  return (data as VectorResponse).data;
};

/** Returns 200 with an empty body, so read it as text rather than JSON. */
export const deleteVector = async (
  libraryId: number | string,
  collectionId: number | string,
  id: number | string,
): Promise<void> => {
  const { error } = await client.delete({
    url: API_PATHS.vectorDelete,
    path: { libraryId: Number(libraryId), collectionId: Number(collectionId), id: Number(id) },
    parseAs: 'text',
  });

  if (error) {
    throw error;
  }
};

export const reorderVector = async (
  libraryId: number | string,
  collectionId: number | string,
  body: ReorderVectorBody,
): Promise<VectorRecord> => {
  const { data, error } = await client.patch<VectorResponse>({
    url: API_PATHS.vectorReorder,
    path: { libraryId: Number(libraryId), collectionId: Number(collectionId) },
    body,
  });

  if (error) {
    throw error;
  }

  return (data as VectorResponse).data;
};
