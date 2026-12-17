import { nextAvailableName } from '@makeit-pod/core/shared/nextAvailableName';
import type { ArtworkObjectFolder } from '@/stores/artwork/objectStore';

const OBJECT_ONBOARDING_STORAGE_KEY = 'artwork:object-onboarding-seen';

export function readOnboardingSeen(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(OBJECT_ONBOARDING_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function persistOnboardingSeen(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(OBJECT_ONBOARDING_STORAGE_KEY, 'true');
  } catch {
    // ignore write failures (private mode etc.)
  }
}

export function nextFolderName(existingNames: Set<string>): string {
  const base = 'New Folder';
  return nextAvailableName(base, existingNames, (suffix) => `${base} (${suffix})`);
}

export interface DeleteEntriesDialogCopy {
  title: string;
  content: string;
}

/** Builds the confirm-delete dialog copy for one or more library entries. */
export function buildDeleteEntriesCopy(
  ids: string[],
  folders: ArtworkObjectFolder[],
): DeleteEntriesDialogCopy {
  const hasFolder = folders.some((folder) => ids.includes(folder.id));
  if (hasFolder) {
    return {
      title: 'Delete this folder?',
      content:
        'All Objects inside this folder will also be permanently deleted. This action cannot be undone.',
    };
  }
  if (ids.length > 1) {
    return {
      title: `Delete ${ids.length} objects?`,
      content:
        'Once deleted, these objects will be permanently removed. This action cannot be undone.',
    };
  }
  return {
    title: 'Delete this object?',
    content: 'Once deleted, this object will be permanently removed. This action cannot be undone.',
  };
}
