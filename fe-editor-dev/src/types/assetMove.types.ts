import type { AssetType } from '@/types/library.types';

export interface MoveCollectionsBody {
  collectionIds: number[];
  targetLibraryId: number;
}

export interface MoveAssetsBody {
  assetIds: number[];
  targetCollectionId: number;
}

export interface MoveResponse {
  data: { movedIds: number[] };
  message: string;
  timestamp: string;
}

export type MovableAssetType = Extract<
  AssetType,
  'clipart' | 'vector' | 'font' | 'pattern' | 'color'
>;
