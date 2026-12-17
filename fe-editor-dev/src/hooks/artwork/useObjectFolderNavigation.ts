'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import toast from '@/components/system/Toast/Toast';
import { OBJECT_TOAST } from '@/constants/artworkObject.constants';
import { DEBOUNCE_SEARCH_MS } from '@/constants/common.constant';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import type { ArtworkObjectFolder } from '@/stores/artwork/objectStore';
import { isNotFoundError } from '@/utils/error.util';

/**
 * Which level of the object library a view shows (the root, or one open
 * folder; flat, no nesting) and its search. Each level starts with a fresh
 * search, as each artwork listing page does.
 */
export function useObjectFolderNavigation() {
  const [folder, setFolder] = useState<ArtworkObjectFolder | null>(null);
  const [search, setSearch] = useState('');
  const debounced = useDebouncedValue(search, DEBOUNCE_SEARCH_MS);
  // A cleared box applies at once, so the debounce never carries the previous
  // level's term into the next level's first request.
  const debouncedSearch = search ? debounced : '';

  const openFolder = useCallback((next: ArtworkObjectFolder) => {
    setSearch('');
    setFolder(next);
  }, []);
  const backToRoot = useCallback(() => {
    setSearch('');
    setFolder(null);
  }, []);

  return { folder, search, setSearch, debouncedSearch, openFolder, backToRoot };
}

/**
 * Error toasts for a folder's object list. Folder queries skip the query-meta
 * toast so a 404 (folder deleted in another session) can say so and fall back
 * to the root instead, as the artwork listing does. Each error toasts once,
 * and only once its fetch has settled (a cached error being refetched waits).
 */
export function useFolderLoadError(
  folder: ArtworkObjectFolder | null,
  error: Error | null,
  isFetching: boolean,
  onFolderMissing?: () => void,
): void {
  const handledRef = useRef<Error | null>(null);
  useEffect(() => {
    if (!folder || !error || isFetching || handledRef.current === error) return;
    handledRef.current = error;
    if (isNotFoundError(error)) {
      toast.warn(OBJECT_TOAST.folderMissing);
      onFolderMissing?.();
    } else {
      toast.danger(OBJECT_TOAST.loadFailed);
    }
  }, [folder, error, isFetching, onFolderMissing]);
}
