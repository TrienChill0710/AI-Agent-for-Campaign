export interface AssetFolderTreeMatches<F, C, I> {
  folders: Array<{ folder: F; collectionCount: number; itemCount: number }>;
  collections: Array<{ collection: C; folderId: number }>;
  items: Array<{ item: I; folderId: number; collectionId: number; collectionName?: string }>;
  isLoading?: boolean;
  isError?: boolean;
}

export const withCount = (count: number, noun: string) =>
  `${count} ${count <= 1 ? noun : `${noun}s`}`;
