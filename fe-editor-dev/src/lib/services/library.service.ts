import { API_PATHS } from '@/constants/api.constant';
import { client } from '@/lib/api/client.gen';
import type {
  AssetType,
  CreateLibraryBody,
  LibraryListResponse,
  LibraryOrderDirection,
  LibraryPagination,
  LibraryRecord,
  LibraryResponse,
  LibrarySearchMatches,
  LibrarySearchResponse,
  UpdateLibraryBody,
} from '@/types/library.types';
import { libraryWithCssColorCodes } from '@/utils/colorCodes.util';

export interface FetchLibrariesParams {
  type: AssetType;
  page?: number;
  limit?: number;
  orderBy?: string;
  orderDirection?: LibraryOrderDirection;
  search?: string;
}

export interface FetchLibrariesResult {
  libraries: LibraryRecord[];
  pagination: LibraryPagination;
}

/** `limit` maxes out at 100 per the API contract; `type` is required. */
export const fetchLibraries = async ({
  type,
  page = 1,
  limit = 10,
  orderBy,
  orderDirection,
  search,
}: FetchLibrariesParams): Promise<FetchLibrariesResult> => {
  const { data, error } = await client.get<LibraryListResponse>({
    url: API_PATHS.libraries,
    query: {
      type,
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

  const payload = (data as LibraryListResponse).data;
  return { libraries: payload.data.map(libraryWithCssColorCodes), pagination: payload.pagination };
};

export const createLibrary = async (body: CreateLibraryBody): Promise<LibraryRecord> => {
  const { data, error } = await client.post<LibraryResponse>({
    url: API_PATHS.libraryCreate,
    body,
  });

  if (error) {
    throw error;
  }

  return libraryWithCssColorCodes((data as LibraryResponse).data);
};

export const searchLibraries = async (
  type: AssetType,
  text: string,
): Promise<LibrarySearchMatches> => {
  const { data, error, response } = await client.get<LibrarySearchResponse>({
    url: API_PATHS.librarySearch,
    query: { type, text },
  });

  if (error) {
    if (response?.status === 400) return { libraries: [], collections: [], items: [] };
    throw error;
  }

  return (data as LibrarySearchResponse).data;
};

export const duplicateLibrary = async (id: number | string): Promise<LibraryRecord> => {
  const { data, error } = await client.post<LibraryResponse>({
    url: API_PATHS.libraryDuplicate,
    path: { id: String(id) },
  });

  if (error) {
    throw error;
  }

  return libraryWithCssColorCodes((data as LibraryResponse).data);
};

export const fetchLibrary = async (id: number | string): Promise<LibraryRecord> => {
  const { data, error } = await client.get<LibraryResponse>({
    url: API_PATHS.libraryDetail,
    path: { id: String(id) },
  });

  if (error) {
    throw error;
  }

  return libraryWithCssColorCodes((data as LibraryResponse).data);
};

export const updateLibrary = async (
  id: number | string,
  body: UpdateLibraryBody,
): Promise<LibraryRecord> => {
  const { data, error } = await client.put<LibraryResponse>({
    url: API_PATHS.libraryUpdate,
    path: { id: String(id) },
    body,
  });

  if (error) {
    throw error;
  }

  return libraryWithCssColorCodes((data as LibraryResponse).data);
};

/**
 * Returns 200 with an empty body, which the JSON parser rejects unless the
 * response is 204 or declares `Content-Length: 0` — so read it as text.
 */
export const deleteLibrary = async (id: number | string): Promise<void> => {
  const { error } = await client.delete({
    url: API_PATHS.libraryDelete,
    path: { id: String(id) },
    parseAs: 'text',
  });

  if (error) {
    throw error;
  }
};
