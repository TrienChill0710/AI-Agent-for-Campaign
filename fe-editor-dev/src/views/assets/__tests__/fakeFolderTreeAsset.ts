import { createRef } from 'react';
import { vi } from 'vitest';
import type { AssetCollectionItem } from '@/components/assets/AssetCollectionCard';
import type { AssetFolderItem } from '@/components/assets/AssetFolderCard';
import type { AssetItem } from '@/components/assets/AssetItemCard';

const NO_MORE = { hasNextPage: false, isFetchingNextPage: false, fetchNextPage: () => {} };
import type {
  AssetItemActions,
  AssetUploadControls,
  FolderTreeAsset,
} from '@/interfaces/folderTreeAsset.interface';

const STAMP = '2026-09-21T04:04:27.000Z';

export const aLibrary = (id: number, name: string): AssetFolderItem => ({ id, name, previews: [] });

export const aCollection = (
  id: number,
  name: string,
  overrides: Partial<AssetCollectionItem> = {},
): AssetCollectionItem => ({
  id,
  name,
  countLabel: '3 vectors',
  itemCount: 3,
  tags: [],
  createdAt: STAMP,
  updatedAt: STAMP,
  previews: [],
  ...overrides,
});

export const anItem = (
  id: number,
  name: string,
  overrides: Partial<AssetItem> = {},
): AssetItem => ({
  id,
  name,
  imageUrl: `https://cdn/${id}.png`,
  createdAt: STAMP,
  updatedAt: STAMP,
  ...overrides,
});

/**
 * A vector-shaped asset whose reads come from `state`, so a test seeds the grid
 * without a network. Writes the views route through their own hooks still hit
 * the (mocked) services; item writes land on `actions`.
 */
export function createFakeFolderTreeAsset() {
  const state = {
    libraries: [] as AssetFolderItem[],
    collections: [] as AssetCollectionItem[],
    items: [] as AssetItem[],
    isLoading: false,
    folderName: 'Summer pack',
    collectionName: 'Leaves',
  };

  const actions: AssetItemActions = {
    rename: vi.fn(async () => true),
    // Settles at once, so a caller waiting on the delete sees it land.
    remove: vi.fn((_ids: Array<number | string>, options?: { onRemoved?: () => void }) =>
      options?.onRemoved?.(),
    ),
    duplicate: vi.fn(async (ids: Array<number | string>) =>
      ids.map((id) => ({ id: Number(id) + 1000 })),
    ),
    changeThumbnail: vi.fn(),
    isPending: false,
  };

  const upload: AssetUploadControls = {
    accept: 'image/svg+xml,.svg',
    uploadFiles: [],
    imageInputRef: createRef<HTMLInputElement>(),
    folderInputRef: createRef<HTMLInputElement>(),
    handleFileChange: vi.fn(),
    dropFiles: vi.fn(),
    handleUploadImages: vi.fn(),
    handleUploadFolders: vi.fn(),
    cancelUploads: vi.fn(),
    dismissUploadList: vi.fn(),
    isUploading: false,
  };

  const asset: FolderTreeAsset = {
    type: 'vector',
    label: 'Vector',
    noun: 'vector',
    itemsTitle: 'Vectors',
    routes: {
      libraries: '/assets/vector',
      library: (libraryId) => `/assets/vector/${libraryId}`,
      collection: (libraryId, collectionId) =>
        `/assets/vector/${libraryId}/collection/${collectionId}`,
    },
    useLibraries: () => ({ items: state.libraries, isLoading: state.isLoading, paging: NO_MORE }),
    useCollections: () => ({
      items: state.collections,
      folderName: state.folderName,
      isLoading: state.isLoading,
      paging: NO_MORE,
    }),
    useItems: () => ({
      items: state.items,
      collectionName: state.collectionName,
      isLoading: state.isLoading,
      actions,
      paging: NO_MORE,
    }),
    useSearch: () => ({ folders: [], collections: [], items: [] }),
    useUpload: () => upload,
    useCollectionElements: () => [],
  };

  return { asset, state, actions, upload };
}
