import { API_PATHS } from '@/constants/api.constant';
import { client } from '@/lib/api/client.gen';
import { Order } from '@/lib/api/types.gen';
import type { OffsetPagination } from '@/types/api.types';
import type { AssetType, MediaRecord } from '@/types/library.types';
import { libraryWithCssColorCodes } from '@/utils/colorCodes.util';

type AssetListSearchKind = 'library' | 'collection' | 'item';

export interface AssetListSearchRow {
  kind: AssetListSearchKind;
  id: number;
  name: string;
  assetType: AssetType;
  collectionsCount?: number;
  itemsCount?: number;
  previewItems?: MediaRecord[];
  libraryId?: number;
  libraryName?: string;
  collectionId?: number;
  collectionName?: string;
  media?: MediaRecord | null;
  thumbnailMedia?: MediaRecord | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface AssetListSearchScope {
  type: AssetType;
  libraryId?: number;
  collectionId?: number;
}

export interface AssetListSearchOrder {
  orderBy?: string;
  orderDirection?: string;
}

interface AssetListSearchPage {
  rows: AssetListSearchRow[];
  pagination: OffsetPagination;
}

interface ListResponse {
  data: { data: AssetListSearchRow[]; pagination: OffsetPagination };
}

const ITEM_LIST_PATHS: Record<AssetType, string> = {
  clipart: API_PATHS.cliparts,
  font: API_PATHS.fonts,
  pattern: API_PATHS.patterns,
  vector: API_PATHS.vectors,
  color: API_PATHS.colors,
};

export const searchAssetList = async (
  { type, libraryId, collectionId }: AssetListSearchScope,
  text: string,
  page = 1,
  limit = 20,
  { orderBy, orderDirection }: AssetListSearchOrder = {},
): Promise<AssetListSearchPage> => {
  const order = { ...(orderBy ? { orderBy } : {}), orderDirection: orderDirection ?? Order.DESC };
  const request =
    libraryId && collectionId
      ? client.get<ListResponse>({
          url: ITEM_LIST_PATHS[type],
          path: { libraryId, collectionId },
          query: { text, page, limit, ...order },
        })
      : libraryId
        ? client.get<ListResponse>({
            url: API_PATHS.collections,
            path: { libraryId },
            query: { text, page, limit, ...order },
          })
        : client.get<ListResponse>({
            url: API_PATHS.libraries,
            query: { type, text, page, limit, ...order },
          });

  const { data, error } = await request;
  if (error) throw error;

  const payload = (data as ListResponse).data;
  const rows =
    libraryId && collectionId
      ? payload.data.map((row) => ({
          ...row,
          kind: 'item' as const,
          assetType: type,
          libraryId,
          collectionId,
        }))
      : payload.data.map(libraryWithCssColorCodes);
  return { rows, pagination: payload.pagination };
};
