import type { UploadedFileData } from '@/interfaces/fileUpload.interface';
import type { CreateClipartItem } from '@/types/library.types';

export const clipartsFromUploads = (files: UploadedFileData[]): CreateClipartItem[] =>
  files.map((file) => ({ name: file.originalName || file.fileName, mediaId: file.id }));

/** Where a folder pick's files land when their folder name is missing (US-13H). */
export const UNCATEGORIZED_COLLECTION = 'Uncategorized';

export const NEW_COLLECTION_NAME = 'Untitled collection';

export interface FolderUploadGroup<T extends { relativePath?: string } = UploadedFileData> {
  /** The collection's name; undefined when the pick was plain files, so the API names it. */
  name?: string;
  files: T[];
}

const folderOf = (file: { relativePath?: string }) =>
  file.relativePath?.split('/')[0]?.trim() ?? '';

/**
 * A folder pick becomes one collection per top-level folder, named after it;
 * files that lost their folder go to "Uncategorized". A plain file pick stays
 * one unnamed collection.
 */
export function groupUploadsByFolder<T extends { relativePath?: string }>(
  files: T[],
): FolderUploadGroup<T>[] {
  if (!files.length) return [];
  if (!files.some((file) => file.relativePath)) return [{ files }];

  const groups = new Map<string, T[]>();
  for (const file of files) {
    const name = folderOf(file) || UNCATEGORIZED_COLLECTION;
    groups.set(name, [...(groups.get(name) ?? []), file]);
  }
  return [...groups].map(([name, grouped]) => ({ name, files: grouped }));
}
