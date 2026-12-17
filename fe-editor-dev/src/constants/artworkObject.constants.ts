import type { ArtworkObjectTypeFilter } from '@/stores/artwork/objectStore';
import type { ArtworkContextAction } from '@/types/artwork.types';

export const OBJECT_NAME_MAX_LENGTH = 100;

/** Page size for the infinitely scrolled Object panel and Manage modal. */
export const OBJECT_LIBRARY_PAGE_SIZE = 30;

export const OBJECT_TYPE_FILTER_OPTIONS: Array<{ key: ArtworkObjectTypeFilter; label: string }> = [
  { key: 'all', label: 'All' },
  { key: 'object', label: 'Object' },
  { key: 'folder', label: 'Folder' },
];

export const OBJECT_TOAST = {
  createFailed: 'Failed to save object. Please try again.',
  loadFailed: "Couldn't load your Objects. Please try again.",
  /** The open folder was deleted elsewhere; the view falls back to the root. */
  folderMissing: 'Folder no longer exists.',
  renameFailed: 'Rename failed. Please try again.',
  duplicateFailed: 'Failed to duplicate. Please try again.',
  moveSuccessTitle: 'Move successful',
  moveSuccessBody: 'Your object has been moved.',
  moveFailed: 'Failed to move item. Please try again.',
  removeFromFolderSuccess: 'Removed from folder',
  removeFromFolderFailed: 'Failed to remove from folder. Please try again.',
  createFolderFailed: 'Failed to create folder. Please try again.',
  deleteFailed: 'Delete failed. Please try again.',
  deleteSuccess: 'Item deleted',
  deleteManySuccess: 'Items deleted',
  placeFailed: "Couldn't add this object. Please try again.",
  /** The object was saved, but the selection changed while saving so it wasn't converted. */
  createdSelectionChanged:
    'Object saved. Your selection changed while saving, so it was left as is.',
  /** Create and place both need an artwork (and a layout) saved on the server. */
  needsSavedArtwork: 'Save your artwork first, then try again.',
} as const;

export const OBJECT_LIBRARY_TEXT = {
  empty: 'No objects yet',
  folderEmpty: 'This folder is empty',
  noResult: 'No result found',
  loadError: "Couldn't load your Objects.",
  retry: 'Try again',
} as const;

export const OBJECT_ONBOARDING_STEPS = [
  {
    title: 'All your objects in one place',
    body: "This panel stores every object you've created, so you can reuse them anytime.",
  },
  {
    title: 'Management object',
    body: 'All your saved Objects live here. Just drag and drop them onto the canvas',
  },
] as const;

/** Manage Object card menu labels, keyed like the artwork listing's card actions. */
export const OBJECT_CARD_ACTION_LABEL: Record<ArtworkContextAction, string> = {
  rename: 'Rename',
  duplicate: 'Duplicate',
  move: 'Move to folder',
  remove_from_folder: 'Remove from folder',
  delete: 'Delete',
};
