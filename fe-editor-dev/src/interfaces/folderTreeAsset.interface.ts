import type { AssetCollectionItem } from '@/components/assets/AssetCollectionCard';
import type { AssetFolderItem } from '@/components/assets/AssetFolderCard';
import type { AssetElement } from '@/components/assets/AssetElementsSection';
import type { AssetItem } from '@/components/assets/AssetItemCard';
import type { ThumbnailValue } from '@/components/library/ChangeThumbnailModal';
import type { useAssetUpload } from '@/hooks/assets/useAssetUpload';
import type { Order } from '@/lib/api/types.gen';
import type { MovableAssetType } from '@/types/assetMove.types';
import type { AssetFolderTreeMatches } from '@/utils/assetSearch.util';

/** A list's next page, for an InfiniteScroll to load as its grid scrolls. */
export interface AssetListPaging {
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  fetchNextPage: () => void;
}

export interface AssetListOrder {
  orderBy?: string;
  orderDirection?: Order;
  search?: string;
}

export interface AssetRemoveOptions {
  /** Runs once a confirmed delete has landed, e.g. to leave selection mode. */
  onRemoved?: () => void;
  /** The one asset being deleted, named in the confirm copy. */
  name?: string;
}

export interface AssetItemActions {
  rename: (id: number | string, name: string) => Promise<boolean>;
  remove: (ids: Array<number | string>, options?: AssetRemoveOptions) => unknown;
  duplicate: (ids: Array<number | string>) => Promise<Array<{ id: number }>>;
  changeThumbnail: (id: number | string, value: ThumbnailValue) => Promise<boolean>;
  isPending: boolean;
}

export type AssetUploadControls = ReturnType<typeof useAssetUpload>;

export interface FolderTreeAsset {
  /** Character has no collections, so it never becomes a folder-tree asset. */
  type: MovableAssetType;
  label: string;
  noun: string;
  itemsTitle: string;
  fit?: 'contain' | 'cover';
  routes: {
    libraries: string;
    library: (libraryId: number | string) => string;
    collection: (libraryId: number | string, collectionId: number | string) => string;
  };
  useLibraries: (
    order?: AssetListOrder,
    limit?: number,
    /** False holds the list back, e.g. Move targets until Move opens. */
    enabled?: boolean,
  ) => { items: AssetFolderItem[]; isLoading: boolean; paging: AssetListPaging };
  useCollections: (
    libraryId: number,
    order?: AssetListOrder,
    limit?: number,
    /** False holds the list back, e.g. Move targets until Move opens. */
    enabled?: boolean,
  ) => {
    items: AssetCollectionItem[];
    folderName: string;
    isLoading: boolean;
    paging: AssetListPaging;
  };
  useItems: (
    libraryId: number,
    collectionId: number,
    order?: AssetListOrder,
  ) => {
    items: AssetItem[];
    collectionName: string;
    isLoading: boolean;
    isMissing?: boolean;
    actions: AssetItemActions;
    paging: AssetListPaging;
  };

  useSearch: (
    query: string,
    scope?: { libraryId?: number; collectionId?: number },
  ) => AssetFolderTreeMatches<AssetFolderItem, AssetCollectionItem, AssetItem>;
  useUpload: (libraryId: number, collectionId?: number) => AssetUploadControls;
  useCollectionElements: (libraryId: number, collectionId?: number) => AssetElement[];
  libraryScrollClassName?: string;
}
