import { API_PATHS } from '@/constants/api.constant';
import { client } from '@/lib/api/client.gen';
import type {
  MovableAssetType,
  MoveAssetsBody,
  MoveCollectionsBody,
  MoveResponse,
} from '@/types/assetMove.types';

/** The API caps a move at 100 ids, and every id must be unique. */
export const MOVE_BATCH_LIMIT = 100;

const ITEM_MOVE_PATHS: Record<MovableAssetType, string> = {
  clipart: API_PATHS.clipartsMove,
  vector: API_PATHS.vectorsMove,
  font: API_PATHS.fontsMove,
  pattern: API_PATHS.patternsMove,
  color: API_PATHS.colorsMove,
};

const movedIds = (result: { data?: unknown; error?: unknown }): number[] => {
  if (result.error) {
    throw result.error;
  }
  return (result.data as MoveResponse).data.movedIds;
};

export const moveCollections = async (
  libraryId: number | string,
  body: MoveCollectionsBody,
): Promise<number[]> =>
  movedIds(
    await client.patch({
      url: API_PATHS.collectionsMove,
      path: { libraryId: Number(libraryId) },
      body,
    }),
  );

export const moveAssets = async (
  type: MovableAssetType,
  libraryId: number | string,
  collectionId: number | string,
  body: MoveAssetsBody,
): Promise<number[]> =>
  movedIds(
    await client.patch({
      url: ITEM_MOVE_PATHS[type],
      path: { libraryId: Number(libraryId), collectionId: Number(collectionId) },
      body,
    }),
  );
