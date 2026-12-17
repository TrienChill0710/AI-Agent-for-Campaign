import { ArtworkObject } from '@/lib/api/sdk.gen';
import type {
  ArtworkObjectBatchResultResponseDto,
  ArtworkObjectControllerFindAllData,
} from '@/lib/api/types.gen';
import {
  folderResponseToFolder,
  objectResponseToItem,
  toListQuery,
  type ObjectLibraryPage,
  type ObjectLibraryPageQuery,
} from '@/lib/artwork/artworkObjectLibraryApi';
import type {
  ArtworkLibraryEntry,
  ArtworkObjectItem,
  ArtworkObjectTypeFilter,
} from '@/stores/artwork/objectStore';
import { nextPageParam } from '@/utils/pagination.util';

/** The `/list` type filter values, taken from the generated SDK so backend changes surface here. */
type ObjectListApiType = NonNullable<
  NonNullable<ArtworkObjectControllerFindAllData['query']>['type']
>;

const TYPE_FILTER_TO_API: Record<ArtworkObjectTypeFilter, ObjectListApiType> = {
  all: 'ALL',
  object: 'OBJECT',
  folder: 'FOLDER',
};

/**
 * One page of the library root: folders plus objects that are in no folder,
 * in the server's order. Objects inside a folder are dropped client-side, the
 * same way the artwork listing keeps its root to top-level items.
 */
export async function fetchArtworkObjectRootPage(
  query: ObjectLibraryPageQuery & { typeFilter?: ArtworkObjectTypeFilter },
): Promise<ObjectLibraryPage<ArtworkLibraryEntry>> {
  const { data } = await ArtworkObject.artworkObjectControllerFindAll({
    query: { ...toListQuery(query), type: TYPE_FILTER_TO_API[query.typeFilter ?? 'all'] },
    throwOnError: true,
  });
  const items: ArtworkLibraryEntry[] = [];
  for (const row of data.data.data) {
    if (row.type === 'FOLDER') items.push(folderResponseToFolder(row));
    else if (row.folderId == null) items.push(objectResponseToItem(row));
  }
  return { items, nextPage: nextPageParam(data.data.pagination) };
}

/** One page of the objects inside a folder (`GET /api/artwork-object/folder/{id}/objects`). */
export async function fetchArtworkObjectsInFolderPage(
  folderServerId: number,
  query: ObjectLibraryPageQuery,
): Promise<ObjectLibraryPage<ArtworkObjectItem>> {
  const { data } = await ArtworkObject.artworkObjectControllerFindAllInFolder({
    path: { id: folderServerId },
    query: toListQuery(query),
    throwOnError: true,
  });
  return {
    items: data.data.data.map(objectResponseToItem),
    nextPage: nextPageParam(data.data.pagination),
  };
}

/**
 * Moves objects out of `folderId` back to the library root
 * (`POST /api/artwork-object/remove-from-folder`). `folderId` is the folder they
 * are expected to be in; objects elsewhere count as failed.
 */
export async function removeArtworkObjectsFromFolder(
  objectIds: number[],
  folderId: number,
): Promise<ArtworkObjectBatchResultResponseDto> {
  const { data } = await ArtworkObject.artworkObjectControllerRemoveFromFolder({
    body: { objectIds, folderId },
    throwOnError: true,
  });
  return data.data;
}
