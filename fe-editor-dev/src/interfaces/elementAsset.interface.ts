import type {
  AssetListOrder,
  AssetListPaging,
  FolderTreeAsset,
} from '@/interfaces/folderTreeAsset.interface';
import type {
  AssetType,
  MediaRecord,
  ThumbnailSaveFields,
  ThumbnailSourceFields,
} from '@/types/library.types';

export type ElementItemId = number | string;

/** The slice of a vector, font or pattern record the asset screens read. */
export interface ElementRecordLike extends ThumbnailSourceFields {
  id: number;
  name: string;
  media?: MediaRecord | null;
  thumbnailMedia?: MediaRecord | null;
  numericalOrder?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateElementItemInput {
  name: string;
  mediaId: number;
  thumbnailMediaId?: number;
}

/** The part of a react-query mutation the factory relies on. */
export interface ElementMutation<TVariables> {
  /** Per-call `onSuccess`, as TanStack's `mutate` takes it. */
  mutate: (variables: TVariables, options?: { onSuccess?: () => void }) => void;
  /** The same call as a promise, so a confirm modal can stay locked until it settles. */
  mutateAsync: (variables: TVariables, options?: { onSuccess?: () => void }) => Promise<unknown>;
  isPending: boolean;
}

export interface ElementRecordListParams extends AssetListOrder {
  libraryId: ElementItemId;
  collectionId: ElementItemId;
  limit?: number;
  enabled?: boolean;
}

export interface ElementUpdateVariables extends ThumbnailSaveFields {
  collectionId: ElementItemId;
  id: ElementItemId;
  name?: string;
}

export interface ElementAssetHooksOptions<TRecord extends ElementRecordLike> {
  type: AssetType;
  /** Patterns tile edge to edge, so their cards crop rather than letterbox. */
  fit?: 'contain' | 'cover';
  thumbnailUpdatedMessage?: string;
  useRecords: (params: ElementRecordListParams) => {
    items: TRecord[];
    isLoading: boolean;
    paging: AssetListPaging;
  };
  useUpdate: (options: { libraryId: ElementItemId }) => ElementMutation<ElementUpdateVariables>;
  useDelete: (options: {
    libraryId: ElementItemId;
    collectionId: ElementItemId;
    onDeleted?: () => void;
  }) => ElementMutation<ElementItemId[]>;
  useCreate: (options: {
    libraryId: ElementItemId;
    collectionId: ElementItemId;
    failureMessage?: string;
  }) => ElementMutation<CreateElementItemInput[]>;
  useSearchItems: (
    libraryId: ElementItemId,
    collectionId: ElementItemId,
    text: string,
  ) => { items: TRecord[]; isLoading?: boolean; isError?: boolean };
  /**
   * Uploading into a new collection only learns the collection id once it has
   * been created, which is past the point a mutation hook can be bound.
   */
  createItems: (
    libraryId: ElementItemId,
    collectionId: ElementItemId,
    items: CreateElementItemInput[],
  ) => Promise<unknown>;
}

export type ElementAssetHooks = Pick<
  FolderTreeAsset,
  | 'fit'
  | 'useLibraries'
  | 'useCollections'
  | 'useItems'
  | 'useSearch'
  | 'useUpload'
  | 'useCollectionElements'
>;
