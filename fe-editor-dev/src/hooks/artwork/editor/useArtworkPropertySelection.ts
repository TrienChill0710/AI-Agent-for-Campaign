'use client';

import {
  useArtworkMultiSelection,
  type ArtworkMultiSelection,
} from '@/hooks/artwork/editor/useArtworkMultiSelection';

export function useArtworkPropertySelection(): ArtworkMultiSelection {
  return useArtworkMultiSelection({ includeObjectChildren: true, recursiveObjectChildren: true });
}
