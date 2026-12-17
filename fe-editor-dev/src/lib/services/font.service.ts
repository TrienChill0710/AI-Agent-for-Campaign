import { API_PATHS } from '@/constants/api.constant';
import { client } from '@/lib/api/client.gen';
import type {
  CreateFontItem,
  ElementItemListParams,
  ElementItemPage,
  ElementItemPageResponse,
  ElementItemResponse,
  ElementItemSearchResponse,
  ElementItemsResponse,
  ReorderFontBody,
  UpdateFontBody,
  FontRecord,
} from '@/types/element.types';

type FontPageResponse = ElementItemPageResponse<'font'>;
type FontListResponse = ElementItemsResponse<'font'>;
type FontSearchResponse = ElementItemSearchResponse<'font'>;
type FontResponse = ElementItemResponse<'font'>;

/** `limit` maxes out at 100 per the API contract. */
export const fetchFonts = async ({
  libraryId,
  collectionId,
  page = 1,
  limit = 10,
  orderBy,
  orderDirection,
}: ElementItemListParams): Promise<ElementItemPage<'font'>> => {
  const { data, error } = await client.get<FontPageResponse>({
    url: API_PATHS.fonts,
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

  const payload = (data as FontPageResponse).data;
  return { items: payload.data, pagination: payload.pagination };
};

/** Creates every font in one request; each needs the media id of an uploaded file. */
export const createFonts = async (
  libraryId: number | string,
  collectionId: number | string,
  fonts: CreateFontItem[],
): Promise<FontRecord[]> => {
  const { data, error } = await client.post<FontListResponse>({
    url: API_PATHS.fontCreate,
    path: { libraryId: Number(libraryId), collectionId: Number(collectionId) },
    body: { fonts },
  });

  if (error) {
    throw error;
  }

  return (data as FontListResponse).data;
};

export const searchFonts = async (
  libraryId: number | string,
  collectionId: number | string,
  text: string,
): Promise<FontRecord[]> => {
  const { data, error } = await client.get<FontSearchResponse>({
    url: API_PATHS.fontSearch,
    path: { libraryId: Number(libraryId), collectionId: Number(collectionId) },
    query: { text },
  });

  if (error) {
    throw error;
  }

  return (data as FontSearchResponse).data.fonts ?? [];
};

export const fetchFont = async (
  libraryId: number | string,
  collectionId: number | string,
  id: number | string,
): Promise<FontRecord> => {
  const { data, error } = await client.get<FontResponse>({
    url: API_PATHS.fontDetail,
    path: { libraryId: Number(libraryId), collectionId: Number(collectionId), id: Number(id) },
  });

  if (error) {
    throw error;
  }

  return (data as FontResponse).data;
};

export const updateFont = async (
  libraryId: number | string,
  collectionId: number | string,
  id: number | string,
  body: UpdateFontBody,
): Promise<FontRecord> => {
  const { data, error } = await client.put<FontResponse>({
    url: API_PATHS.fontUpdate,
    path: { libraryId: Number(libraryId), collectionId: Number(collectionId), id: Number(id) },
    body,
  });

  if (error) {
    throw error;
  }

  return (data as FontResponse).data;
};

/** Returns 200 with an empty body, so read it as text rather than JSON. */
export const deleteFont = async (
  libraryId: number | string,
  collectionId: number | string,
  id: number | string,
): Promise<void> => {
  const { error } = await client.delete({
    url: API_PATHS.fontDelete,
    path: { libraryId: Number(libraryId), collectionId: Number(collectionId), id: Number(id) },
    parseAs: 'text',
  });

  if (error) {
    throw error;
  }
};

export const reorderFont = async (
  libraryId: number | string,
  collectionId: number | string,
  body: ReorderFontBody,
): Promise<FontRecord> => {
  const { data, error } = await client.patch<FontResponse>({
    url: API_PATHS.fontReorder,
    path: { libraryId: Number(libraryId), collectionId: Number(collectionId) },
    body,
  });

  if (error) {
    throw error;
  }

  return (data as FontResponse).data;
};
