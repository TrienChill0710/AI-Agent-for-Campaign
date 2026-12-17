import { API_PATHS } from '@/constants/api.constant';
import { client } from '@/lib/api/client.gen';
import type {
  CreateColorItem,
  ElementItemListParams,
  ElementItemPage,
  ElementItemPageResponse,
  ElementItemResponse,
  ElementItemSearchResponse,
  ElementItemsResponse,
  ReorderColorBody,
  UpdateColorBody,
  ColorRecord,
} from '@/types/element.types';

type ColorPageResponse = ElementItemPageResponse<'color'>;
type ColorListResponse = ElementItemsResponse<'color'>;
type ColorSearchResponse = ElementItemSearchResponse<'color'>;
type ColorResponse = ElementItemResponse<'color'>;

export const fetchColors = async ({
  libraryId,
  collectionId,
  page = 1,
  limit = 10,
  orderBy,
  orderDirection,
}: ElementItemListParams): Promise<ElementItemPage<'color'>> => {
  const { data, error } = await client.get<ColorPageResponse>({
    url: API_PATHS.colors,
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

  const payload = (data as ColorPageResponse).data;
  return { items: payload.data, pagination: payload.pagination };
};

/** Creates every color in one request. */
export const createColors = async (
  libraryId: number | string,
  collectionId: number | string,
  colors: CreateColorItem[],
): Promise<ColorRecord[]> => {
  const { data, error } = await client.post<ColorListResponse>({
    url: API_PATHS.colorCreate,
    path: { libraryId: Number(libraryId), collectionId: Number(collectionId) },
    body: { colors },
  });

  if (error) {
    throw error;
  }

  return (data as ColorListResponse).data;
};

export const searchColors = async (
  libraryId: number | string,
  collectionId: number | string,
  text: string,
): Promise<ColorRecord[]> => {
  const { data, error } = await client.get<ColorSearchResponse>({
    url: API_PATHS.colorSearch,
    path: { libraryId: Number(libraryId), collectionId: Number(collectionId) },
    query: { text },
  });

  if (error) {
    throw error;
  }

  return (data as ColorSearchResponse).data.colors ?? [];
};

export const fetchColor = async (
  libraryId: number | string,
  collectionId: number | string,
  id: number | string,
): Promise<ColorRecord> => {
  const { data, error } = await client.get<ColorResponse>({
    url: API_PATHS.colorDetail,
    path: { libraryId: Number(libraryId), collectionId: Number(collectionId), id: Number(id) },
  });

  if (error) {
    throw error;
  }

  return (data as ColorResponse).data;
};

export const updateColor = async (
  libraryId: number | string,
  collectionId: number | string,
  id: number | string,
  body: UpdateColorBody,
): Promise<ColorRecord> => {
  const { data, error } = await client.put<ColorResponse>({
    url: API_PATHS.colorUpdate,
    path: { libraryId: Number(libraryId), collectionId: Number(collectionId), id: Number(id) },
    body,
  });

  if (error) {
    throw error;
  }

  return (data as ColorResponse).data;
};

export const deleteColor = async (
  libraryId: number | string,
  collectionId: number | string,
  id: number | string,
): Promise<void> => {
  const { error } = await client.delete({
    url: API_PATHS.colorDelete,
    path: { libraryId: Number(libraryId), collectionId: Number(collectionId), id: Number(id) },
    parseAs: 'text',
  });

  if (error) {
    throw error;
  }
};

export const reorderColor = async (
  libraryId: number | string,
  collectionId: number | string,
  body: ReorderColorBody,
): Promise<ColorRecord> => {
  const { data, error } = await client.patch<ColorResponse>({
    url: API_PATHS.colorReorder,
    path: { libraryId: Number(libraryId), collectionId: Number(collectionId) },
    body,
  });

  if (error) {
    throw error;
  }

  return (data as ColorResponse).data;
};

export const duplicateColor = async (
  libraryId: number | string,
  collectionId: number | string,
  id: number | string,
  name: string,
): Promise<ColorRecord[]> => {
  const record = await fetchColor(libraryId, collectionId, id);
  const copy: CreateColorItem = {
    name,
    fillType: record.fillType,
    ...(record.solidHex ? { solidHex: record.solidHex } : {}),
    ...(record.solidOpacity !== null ? { solidOpacity: record.solidOpacity } : {}),
    ...(record.gradientType ? { gradientType: record.gradientType } : {}),
    ...(record.gradientAngle !== null ? { gradientAngle: record.gradientAngle } : {}),
    ...(record.gradientStops ? { gradientStops: record.gradientStops } : {}),
    ...(record.thumbnailMedia ? { thumbnailMediaId: record.thumbnailMedia.id } : {}),
  };
  return createColors(libraryId, collectionId, [copy]);
};
