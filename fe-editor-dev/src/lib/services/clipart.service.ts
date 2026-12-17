import { API_PATHS } from '@/constants/api.constant';
import { client } from '@/lib/api/client.gen';
import type { OffsetPagination } from '@/types/api.types';
import type {
  ClipartListResponse,
  ClipartPageResponse,
  ClipartRecord,
  ClipartResponse,
  ClipartSearchResponse,
  CreateClipartItem,
  LibraryOrderDirection,
  ReorderClipartBody,
  UpdateClipartBody,
} from '@/types/library.types';

export interface FetchClipartsParams {
  libraryId: number | string;
  collectionId: number | string;
  page?: number;
  limit?: number;
  orderBy?: string;
  orderDirection?: LibraryOrderDirection;
}

export interface FetchClipartsResult {
  cliparts: ClipartRecord[];
  pagination: OffsetPagination;
}

/** `limit` maxes out at 100 per the API contract. */
export const fetchCliparts = async ({
  libraryId,
  collectionId,
  page = 1,
  limit = 10,
  orderBy,
  orderDirection,
}: FetchClipartsParams): Promise<FetchClipartsResult> => {
  const { data, error } = await client.get<ClipartPageResponse>({
    url: API_PATHS.cliparts,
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

  const payload = (data as ClipartPageResponse).data;
  return { cliparts: payload.data, pagination: payload.pagination };
};

/** Creates every clipart in one request; each needs the media id of an uploaded file. */
export const createCliparts = async (
  libraryId: number | string,
  collectionId: number | string,
  cliparts: CreateClipartItem[],
): Promise<ClipartRecord[]> => {
  const { data, error } = await client.post<ClipartListResponse>({
    url: API_PATHS.clipartCreate,
    path: { libraryId: Number(libraryId), collectionId: Number(collectionId) },
    body: { cliparts },
  });

  if (error) {
    throw error;
  }

  return (data as ClipartListResponse).data;
};

export const searchCliparts = async (
  libraryId: number | string,
  collectionId: number | string,
  text: string,
): Promise<ClipartRecord[]> => {
  const { data, error } = await client.get<ClipartSearchResponse>({
    url: API_PATHS.clipartSearch,
    path: { libraryId: Number(libraryId), collectionId: Number(collectionId) },
    query: { text },
  });

  if (error) {
    throw error;
  }

  return (data as ClipartSearchResponse).data.cliparts;
};

export const fetchClipart = async (
  libraryId: number | string,
  collectionId: number | string,
  id: number | string,
): Promise<ClipartRecord> => {
  const { data, error } = await client.get<ClipartResponse>({
    url: API_PATHS.clipartDetail,
    path: { libraryId: Number(libraryId), collectionId: Number(collectionId), id: Number(id) },
  });

  if (error) {
    throw error;
  }

  return (data as ClipartResponse).data;
};

export const updateClipart = async (
  libraryId: number | string,
  collectionId: number | string,
  id: number | string,
  body: UpdateClipartBody,
): Promise<ClipartRecord> => {
  const { data, error } = await client.put<ClipartResponse>({
    url: API_PATHS.clipartUpdate,
    path: { libraryId: Number(libraryId), collectionId: Number(collectionId), id: Number(id) },
    body,
  });

  if (error) {
    throw error;
  }

  return (data as ClipartResponse).data;
};

/** Returns 200 with an empty body, so read it as text rather than JSON. */
export const deleteClipart = async (
  libraryId: number | string,
  collectionId: number | string,
  id: number | string,
): Promise<void> => {
  const { error } = await client.delete({
    url: API_PATHS.clipartDelete,
    path: { libraryId: Number(libraryId), collectionId: Number(collectionId), id: Number(id) },
    parseAs: 'text',
  });

  if (error) {
    throw error;
  }
};

export const reorderClipart = async (
  libraryId: number | string,
  collectionId: number | string,
  body: ReorderClipartBody,
): Promise<ClipartRecord> => {
  const { data, error } = await client.patch<ClipartResponse>({
    url: API_PATHS.clipartReorder,
    path: { libraryId: Number(libraryId), collectionId: Number(collectionId) },
    body,
  });

  if (error) {
    throw error;
  }

  return (data as ClipartResponse).data;
};
