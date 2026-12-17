import { API_PATHS } from '@/constants/api.constant';
import { client } from '@/lib/api/client.gen';
import type {
  CreatePatternItem,
  ElementItemListParams,
  ElementItemPage,
  ElementItemPageResponse,
  ElementItemResponse,
  ElementItemSearchResponse,
  ElementItemsResponse,
  ReorderPatternBody,
  UpdatePatternBody,
  PatternRecord,
} from '@/types/element.types';

type PatternPageResponse = ElementItemPageResponse<'pattern'>;
type PatternListResponse = ElementItemsResponse<'pattern'>;
type PatternSearchResponse = ElementItemSearchResponse<'pattern'>;
type PatternResponse = ElementItemResponse<'pattern'>;

export const fetchPatterns = async ({
  libraryId,
  collectionId,
  page = 1,
  limit = 10,
  orderBy,
  orderDirection,
}: ElementItemListParams): Promise<ElementItemPage<'pattern'>> => {
  const { data, error } = await client.get<PatternPageResponse>({
    url: API_PATHS.patterns,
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

  const payload = (data as PatternPageResponse).data;
  return { items: payload.data, pagination: payload.pagination };
};

export const createPatterns = async (
  libraryId: number | string,
  collectionId: number | string,
  patterns: CreatePatternItem[],
): Promise<PatternRecord[]> => {
  const { data, error } = await client.post<PatternListResponse>({
    url: API_PATHS.patternCreate,
    path: { libraryId: Number(libraryId), collectionId: Number(collectionId) },
    body: { patterns },
  });

  if (error) {
    throw error;
  }

  return (data as PatternListResponse).data;
};

export const searchPatterns = async (
  libraryId: number | string,
  collectionId: number | string,
  text: string,
): Promise<PatternRecord[]> => {
  const { data, error } = await client.get<PatternSearchResponse>({
    url: API_PATHS.patternSearch,
    path: { libraryId: Number(libraryId), collectionId: Number(collectionId) },
    query: { text },
  });

  if (error) {
    throw error;
  }

  return (data as PatternSearchResponse).data.patterns ?? [];
};

export const fetchPattern = async (
  libraryId: number | string,
  collectionId: number | string,
  id: number | string,
): Promise<PatternRecord> => {
  const { data, error } = await client.get<PatternResponse>({
    url: API_PATHS.patternDetail,
    path: { libraryId: Number(libraryId), collectionId: Number(collectionId), id: Number(id) },
  });

  if (error) {
    throw error;
  }

  return (data as PatternResponse).data;
};

export const updatePattern = async (
  libraryId: number | string,
  collectionId: number | string,
  id: number | string,
  body: UpdatePatternBody,
): Promise<PatternRecord> => {
  const { data, error } = await client.put<PatternResponse>({
    url: API_PATHS.patternUpdate,
    path: { libraryId: Number(libraryId), collectionId: Number(collectionId), id: Number(id) },
    body,
  });

  if (error) {
    throw error;
  }

  return (data as PatternResponse).data;
};

export const deletePattern = async (
  libraryId: number | string,
  collectionId: number | string,
  id: number | string,
): Promise<void> => {
  const { error } = await client.delete({
    url: API_PATHS.patternDelete,
    path: { libraryId: Number(libraryId), collectionId: Number(collectionId), id: Number(id) },
    parseAs: 'text',
  });

  if (error) {
    throw error;
  }
};

export const reorderPattern = async (
  libraryId: number | string,
  collectionId: number | string,
  body: ReorderPatternBody,
): Promise<PatternRecord> => {
  const { data, error } = await client.patch<PatternResponse>({
    url: API_PATHS.patternReorder,
    path: { libraryId: Number(libraryId), collectionId: Number(collectionId) },
    body,
  });

  if (error) {
    throw error;
  }

  return (data as PatternResponse).data;
};
