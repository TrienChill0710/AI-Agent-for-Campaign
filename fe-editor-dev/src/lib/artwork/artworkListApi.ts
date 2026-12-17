import { ArtWork } from '@/lib/api/sdk.gen';
import { Order } from '@/lib/api/types.gen';
import type { ArtworkItem, SortKey } from '@/types/artwork.types';

export type ArtworkListApiType = 'ALL' | 'ARTWORK' | 'FOLDER';

export interface ArtworkListApiSort {
  orderBy: string;
  orderDirection: Order;
}

export interface ArtworkListPagination {
  limit?: number;
  currentPage?: number;
  totalRecords?: number;
  totalPages?: number;
}

export interface ArtworkListPayload {
  data?: ArtworkItem[];
  pagination?: ArtworkListPagination;
}

export interface ArtworkListResponse {
  data?: ArtworkListPayload | ArtworkItem[] | Array<{ data?: ArtworkItem[] }>;
  pagination?: ArtworkListPagination;
  message?: string;
  timestamp?: string;
}

interface FetchArtworkListParams {
  page: number;
  limit: number;
  search?: string;
  sort?: ArtworkListApiSort;
  type: ArtworkListApiType;
  signal?: AbortSignal;
}

export function mapArtworkSortToApi(sortBy: SortKey): ArtworkListApiSort | undefined {
  if (sortBy === 'alphabetical_asc') return { orderBy: 'name', orderDirection: Order.ASC };
  if (sortBy === 'alphabetical_desc') return { orderBy: 'name', orderDirection: Order.DESC };
  if (sortBy === 'date_created') return { orderBy: 'createdAt', orderDirection: Order.DESC };
  if (sortBy === 'last_viewed') return { orderBy: 'updatedAt', orderDirection: Order.DESC };
  return undefined;
}

export function getArtworkListPayload(page: ArtworkListResponse): ArtworkListPayload {
  if (Array.isArray(page.data)) {
    const nestedItems = page.data.flatMap((entry) => {
      if (entry && typeof entry === 'object' && 'data' in entry && Array.isArray(entry.data)) {
        return entry.data;
      }

      return [entry as ArtworkItem];
    });

    return { data: nestedItems, pagination: page.pagination };
  }

  return page.data ?? {};
}

export function getNextArtworkPageParam(lastPage: ArtworkListResponse): number | undefined {
  const pagination = getArtworkListPayload(lastPage).pagination;

  if (!pagination?.currentPage || !pagination?.totalPages) {
    return undefined;
  }

  return pagination.currentPage < pagination.totalPages ? pagination.currentPage + 1 : undefined;
}

export async function fetchArtworkList({
  page,
  limit,
  search,
  sort,
  type,
  signal,
}: FetchArtworkListParams): Promise<ArtworkListResponse> {
  const { data } = await ArtWork.artworkControllerFindAll({
    query: {
      limit,
      page,
      search: search?.trim() || undefined,
      type,
      ...sort,
    },
    signal,
    throwOnError: true,
  });

  return data as ArtworkListResponse;
}
