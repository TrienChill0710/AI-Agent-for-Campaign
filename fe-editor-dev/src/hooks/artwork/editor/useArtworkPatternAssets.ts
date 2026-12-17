'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import { artworkAssetsControllerListQueryKey } from '@/lib/api/@tanstack/react-query.gen';
import type { ArtworkAssetResponseDto } from '@/lib/api/types.gen';
import { listArtworkAssets } from '@/lib/artwork/assets/listArtworkAssets';
import {
  toUploadedArtworkAsset,
  useArtworkAssetMutations,
} from '@/hooks/artwork/editor/useArtworkAssetMutations';

export type UploadedPattern = { id: number; name: string; url: string };

const UPLOAD_PATTERN_MUTATION_KEY = 'upload-pattern';
const DELETE_PATTERN_MUTATION_KEY = 'delete-pattern';
const PATTERN_LIST_STALE_MS = 5 * 60 * 1000;
const EMPTY_PATTERNS: UploadedPattern[] = [];

export function patternAssetsQueryKey(artworkId: number | null) {
  return [
    ...artworkAssetsControllerListQueryKey({
      path: { artworkId: artworkId ?? 0 },
      query: { type: 'pattern' },
    }),
    'all',
  ] as const;
}

function toUploadedPattern(asset: ArtworkAssetResponseDto): UploadedPattern {
  const { id, name, url } = toUploadedArtworkAsset(asset);
  return { id, name, url };
}

export function useArtworkPatternAssets(options: { refetchOnMount?: 'always' } = {}) {
  const { artworkId, canUpload, upload, remove } = useArtworkAssetMutations({
    kind: 'pattern',
    uploadKey: UPLOAD_PATTERN_MUTATION_KEY,
    deleteKey: DELETE_PATTERN_MUTATION_KEY,
    missingArtworkMessage: 'Save the artwork before uploading a pattern.',
  });
  const queryClient = useQueryClient();
  const { data, isSuccess, isFetching } = useQuery({
    queryKey: patternAssetsQueryKey(artworkId),
    queryFn: async () => {
      if (artworkId === null) return EMPTY_PATTERNS;
      const assets = await listArtworkAssets(artworkId, 'pattern');
      return assets
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id - a.id)
        .map(toUploadedPattern);
    },
    enabled: artworkId !== null,
    staleTime: PATTERN_LIST_STALE_MS,
    refetchOnMount: options.refetchOnMount,
  });
  const updateListedPatterns = useCallback(
    (update: (previous: UploadedPattern[]) => UploadedPattern[]) => {
      const key = patternAssetsQueryKey(artworkId);
      const state = queryClient.getQueryState(key);
      if (state?.status === 'success' && state.fetchStatus === 'idle') {
        queryClient.setQueryData<UploadedPattern[]>(key, (previous = []) => update(previous));
        return;
      }
      void queryClient
        .cancelQueries({ queryKey: key })
        .then(() => queryClient.invalidateQueries({ queryKey: key }));
    },
    [artworkId, queryClient],
  );

  const uploadPattern = useCallback(
    async (file: File): Promise<UploadedPattern> => {
      const { id, name, url } = await upload(file);
      const pattern = { id, name, url };
      updateListedPatterns((previous) => [
        pattern,
        ...previous.filter((item) => item.id !== pattern.id),
      ]);
      return pattern;
    },
    [upload, updateListedPatterns],
  );

  const deletePattern = useCallback(
    async (id: number): Promise<void> => {
      if (artworkId === null) return;
      await remove(id);
      updateListedPatterns((previous) => previous.filter((item) => item.id !== id));
    },
    [artworkId, remove, updateListedPatterns],
  );

  return {
    canUpload,
    isLoaded: isSuccess && !isFetching,
    patterns: data ?? EMPTY_PATTERNS,
    uploadPattern,
    deletePattern,
  };
}
