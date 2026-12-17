import { OBJECT_LIBRARY_PAGE_SIZE } from '@/constants/artworkObject.constants';
import { ArtworkObject } from '@/lib/api/sdk.gen';
import {
  Order,
  type ArtworkObjectBatchResultResponseDto,
  type ArtworkObjectLibraryItemResponseDto,
  type ArtworkObjectResponseDto,
} from '@/lib/api/types.gen';
import type {
  ArtworkLibraryEntry,
  ArtworkObjectFolder,
  ArtworkObjectItem,
} from '@/stores/artwork/objectStore';
import type { SortKey } from '@/types/artwork.types';
import { nextPageParam } from '@/utils/pagination.util';

/** Backend max page size; used only to walk the folder list for the move picker. */
const FOLDER_OPTIONS_PAGE_LIMIT = 100;

const toObjectEntryId = (id: number): string => `object-${id}`;
const toFolderEntryId = (id: number): string => `folder-${id}`;

const toTime = (iso: string | undefined, fallback: number): number => {
  const time = iso ? Date.parse(iso) : Number.NaN;
  return Number.isFinite(time) ? time : fallback;
};

/** Fields every object row shares (`/panel`, `/list` and `/folder/{id}/objects`). */
type ObjectRowDto = Pick<
  ArtworkObjectResponseDto,
  'id' | 'name' | 'thumbnail' | 'folderId' | 'createdAt' | 'lastUsedAt'
>;

export function objectResponseToItem(dto: ObjectRowDto): ArtworkObjectItem {
  const createdAt = toTime(dto.createdAt, 0);
  return {
    id: toObjectEntryId(dto.id),
    serverId: dto.id,
    kind: 'object',
    name: dto.name,
    thumbnailSeed: dto.name || String(dto.id),
    thumbnailUrl: dto.thumbnail,
    folderId: dto.folderId != null ? toFolderEntryId(dto.folderId) : null,
    createdAt,
    lastViewedAt: toTime(dto.lastUsedAt, createdAt),
  };
}

export function folderResponseToFolder(
  dto: ArtworkObjectLibraryItemResponseDto,
): ArtworkObjectFolder {
  const createdAt = toTime(dto.createdAt, 0);
  return {
    id: toFolderEntryId(dto.id),
    serverId: dto.id,
    kind: 'folder',
    name: dto.name,
    objectCount: dto.objectCount ?? 0,
    createdAt,
    lastViewedAt: toTime(dto.updatedAt, createdAt),
  };
}

/** Splits namespaced library entries into the `{objectIds, folderIds}` batch body. */
function toObjectBatch(entries: readonly ArtworkLibraryEntry[]): {
  objectIds: number[];
  folderIds: number[];
} {
  const batch = { objectIds: [] as number[], folderIds: [] as number[] };
  for (const entry of entries) {
    (entry.kind === 'folder' ? batch.folderIds : batch.objectIds).push(entry.serverId);
  }
  return batch;
}

/** One page of a library list plus the next page to request (`undefined` on the last page). */
export interface ObjectLibraryPage<T> {
  items: T[];
  nextPage?: number;
}

export interface ObjectLibraryPageQuery {
  page: number;
  /** Server-side case-insensitive partial match on the name. */
  search?: string;
  /** Defaults to newest first. */
  sortBy?: SortKey;
  /** Defaults to `OBJECT_LIBRARY_PAGE_SIZE`. */
  limit?: number;
}

type ObjectListSort = {
  orderBy: 'name' | 'createdAt' | 'lastUsedAt';
  orderDirection: Order;
};

const SORT_TO_API: Record<SortKey, ObjectListSort> = {
  none: { orderBy: 'createdAt', orderDirection: Order.DESC },
  alphabetical_asc: { orderBy: 'name', orderDirection: Order.ASC },
  alphabetical_desc: { orderBy: 'name', orderDirection: Order.DESC },
  date_created: { orderBy: 'createdAt', orderDirection: Order.DESC },
  last_viewed: { orderBy: 'lastUsedAt', orderDirection: Order.DESC },
};

export function toListQuery({
  page,
  search,
  sortBy = 'none',
  limit = OBJECT_LIBRARY_PAGE_SIZE,
}: ObjectLibraryPageQuery) {
  return {
    page,
    limit,
    search: search?.trim() || undefined,
    ...SORT_TO_API[sortBy],
  };
}

/** One page of every object (root and inside folders): the Object panel's root search. */
export async function fetchArtworkObjectsPage(
  query: ObjectLibraryPageQuery,
): Promise<ObjectLibraryPage<ArtworkObjectItem>> {
  const { data } = await ArtworkObject.artworkObjectControllerFindPanel({
    query: toListQuery(query),
    throwOnError: true,
  });
  return {
    items: data.data.data.map(objectResponseToItem),
    nextPage: nextPageParam(data.data.pagination),
  };
}

/** One page of folders; walked by `fetchAllArtworkObjectFolders` for the move picker. */
export async function fetchArtworkObjectFoldersPage(
  query: ObjectLibraryPageQuery,
): Promise<ObjectLibraryPage<ArtworkObjectFolder>> {
  const { data } = await ArtworkObject.artworkObjectControllerFindAll({
    query: { ...toListQuery(query), type: 'FOLDER' },
    throwOnError: true,
  });
  return {
    items: data.data.data.filter((row) => row.type === 'FOLDER').map(folderResponseToFolder),
    nextPage: nextPageParam(data.data.pagination),
  };
}

/**
 * Every folder, for the Move-to-folder picker (it must offer all targets, not
 * just the loaded grid page). Folders are few, so walking the pages is cheap.
 */
export async function fetchAllArtworkObjectFolders(): Promise<ArtworkObjectFolder[]> {
  const folders: ArtworkObjectFolder[] = [];
  let page: number | undefined = 1;
  while (page !== undefined) {
    const result = await fetchArtworkObjectFoldersPage({
      page,
      limit: FOLDER_OPTIONS_PAGE_LIMIT,
      sortBy: 'alphabetical_asc',
    });
    folders.push(...result.items);
    page = result.nextPage;
  }
  return folders;
}

export async function renameArtworkObjectEntry(
  entry: ArtworkLibraryEntry,
  name: string,
): Promise<void> {
  const options = { path: { id: entry.serverId }, body: { name }, throwOnError: true as const };
  if (entry.kind === 'folder') await ArtworkObject.artworkObjectControllerUpdateFolder(options);
  else await ArtworkObject.artworkObjectControllerUpdate(options);
}

/** Returns the namespaced ids of the copies so the grid can highlight them. */
export async function duplicateArtworkObjectEntries(
  entries: readonly ArtworkLibraryEntry[],
): Promise<string[]> {
  const { data } = await ArtworkObject.artworkObjectControllerDuplicate({
    body: toObjectBatch(entries),
    throwOnError: true,
  });
  return [
    ...data.data.folders.map((folder) => toFolderEntryId(folder.id)),
    ...data.data.objects.map((object) => toObjectEntryId(object.id)),
  ];
}

export async function moveArtworkObjectsToFolder(
  objectIds: number[],
  folderId: number,
): Promise<ArtworkObjectBatchResultResponseDto> {
  const { data } = await ArtworkObject.artworkObjectControllerMoveToFolder({
    body: { objectIds, folderId },
    throwOnError: true,
  });
  return data.data;
}

export async function deleteArtworkObjectEntries(
  entries: readonly ArtworkLibraryEntry[],
): Promise<ArtworkObjectBatchResultResponseDto> {
  // Deleting a folder already deletes its objects; sending them too would
  // count them as failed once the cascade removed them.
  const deletedFolderIds = new Set(
    entries.filter((entry) => entry.kind === 'folder').map((entry) => entry.id),
  );
  const { data } = await ArtworkObject.artworkObjectControllerRemove({
    body: toObjectBatch(
      entries.filter(
        (entry) =>
          entry.kind === 'folder' || !entry.folderId || !deletedFolderIds.has(entry.folderId),
      ),
    ),
    throwOnError: true,
  });
  return data.data;
}

export async function createArtworkObjectFolder(name: string): Promise<ArtworkObjectFolder> {
  const { data } = await ArtworkObject.artworkObjectControllerCreateFolder({
    body: { name },
    throwOnError: true,
  });
  return folderResponseToFolder(data.data);
}
