import { API_PATHS } from '@/constants/api.constant';
import { client } from '@/lib/api/client.gen';
import type {
  CreateTagBody,
  TagPageResponse,
  TagRecord,
  TagResponse,
  UpdateTagBody,
} from '@/types/library.types';
import type { OffsetPagination } from '@/types/api.types';

export interface FetchTagsParams {
  page?: number;
  limit?: number;
  search?: string;
  orderBy?: string;
  orderDirection?: string;
}

export interface FetchTagsResult {
  tags: TagRecord[];
  pagination: OffsetPagination;
}

/** `limit` defaults to 10 on the API, which is small enough to hide tags. */
export const fetchTags = async ({
  page = 1,
  limit = 20,
  search,
  orderBy,
  orderDirection,
}: FetchTagsParams = {}): Promise<FetchTagsResult> => {
  const { data, error } = await client.get<TagPageResponse>({
    url: API_PATHS.tags,
    query: {
      page,
      limit,
      ...(search ? { search } : {}),
      ...(orderBy ? { orderBy } : {}),
      ...(orderDirection ? { orderDirection } : {}),
    },
  });

  if (error) {
    throw error;
  }

  const payload = (data as TagPageResponse).data;
  return { tags: payload.data, pagination: payload.pagination };
};

export const createTag = async (body: CreateTagBody): Promise<TagRecord> => {
  const { data, error } = await client.post<TagResponse>({
    url: API_PATHS.tagCreate,
    body,
  });

  if (error) {
    throw error;
  }

  return (data as TagResponse).data;
};

/**
 * The spec declares a required `shopId` path param that `/api/tags/{id}` has no
 * slot for, so the generated client would force callers to invent one. Only
 * `id` is sent here; drop this note once the backend annotation is fixed.
 */
export const fetchTag = async (id: number | string): Promise<TagRecord> => {
  const { data, error } = await client.get<TagResponse>({
    url: API_PATHS.tagDetail,
    path: { id: String(id) },
  });

  if (error) {
    throw error;
  }

  return (data as TagResponse).data;
};

export const updateTag = async (id: number | string, body: UpdateTagBody): Promise<TagRecord> => {
  const { data, error } = await client.put<TagResponse>({
    url: API_PATHS.tagUpdate,
    path: { id: String(id) },
    body,
  });

  if (error) {
    throw error;
  }

  return (data as TagResponse).data;
};

/** Returns 200 with an empty body, which the JSON parser rejects — read as text. */
export const deleteTag = async (id: number | string): Promise<void> => {
  const { error } = await client.delete({
    url: API_PATHS.tagDelete,
    path: { id: String(id) },
    parseAs: 'text',
  });

  if (error) {
    throw error;
  }
};
