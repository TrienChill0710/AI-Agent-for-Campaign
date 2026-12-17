'use client';

import { useQuery } from '@tanstack/react-query';
import isEqual from 'lodash/isEqual';
import { useEffect, useMemo, useState } from 'react';
import {
  ARTWORK_PAGE_THUMBNAIL_SIDE,
  ARTWORK_TEXTURE_SIDE,
  type ArtworkPageTexture,
  type ArtworkResponse,
  artworkTextureQueryOptions,
  paintArtworkPageTexture,
  paintedArtworkPageTexture,
} from './useArtworkTextureUrl';

type PaintedPages = Record<number, ArtworkPageTexture | null>;

const NO_PAGE_IDS: readonly number[] = [];
const NO_PAINTED_PAGES: PaintedPages = {};

const parsePageIds = (pageIdsKey: string) => (pageIdsKey ? pageIdsKey.split(',').map(Number) : []);

function paintedPagesOf(
  artwork: ArtworkResponse | undefined,
  pageIds: readonly number[],
  side: number,
): PaintedPages {
  if (!artwork || pageIds.length === 0) return NO_PAINTED_PAGES;
  const pages: PaintedPages = {};
  for (const pageId of pageIds) {
    const texture = paintedArtworkPageTexture(artwork, pageId, side);
    if (texture !== undefined) pages[pageId] = texture;
  }
  return pages;
}

export function useArtworkPageTextures(
  artworkId: string | number | null | undefined,
  pageIds: readonly number[] = NO_PAGE_IDS,
  side = ARTWORK_TEXTURE_SIDE,
) {
  const id = artworkId == null ? Number.NaN : Number(artworkId);
  const isActive = Number.isFinite(id) && pageIds.length > 0;
  const {
    data: response,
    isLoading: isFetching,
    isError,
  } = useQuery({
    ...artworkTextureQueryOptions(id),
    enabled: isActive,
  });
  const artwork = response?.data;
  const pageIdsKey = [...new Set(pageIds)].sort((a, b) => a - b).join(',');
  const [painted, setPainted] = useState<PaintedPages>(() =>
    paintedPagesOf(artwork, parsePageIds(pageIdsKey), side),
  );

  useEffect(() => {
    const ids = parsePageIds(pageIdsKey);
    const sync = () =>
      setPainted((prev) => {
        const next = paintedPagesOf(artwork, ids, side);
        return isEqual(prev, next) ? prev : next;
      });
    sync();
    if (!artwork) return;
    let cancelled = false;
    for (const pageId of ids) {
      if (paintedArtworkPageTexture(artwork, pageId, side) !== undefined) continue;
      void paintArtworkPageTexture(artwork, pageId, side).then(() => {
        if (!cancelled) sync();
      });
    }
    return () => {
      cancelled = true;
    };
  }, [artwork, pageIdsKey, side]);

  return useMemo(() => {
    const ids = parsePageIds(pageIdsKey);
    const isUnavailable = isActive && !artwork && isError;
    const textures: PaintedPages = {};
    for (const pageId of ids) {
      const texture = isUnavailable ? null : painted[pageId];
      if (texture !== undefined) textures[pageId] = texture;
    }
    return {
      textures,
      isLoading: isActive && (isFetching || ids.some((pageId) => textures[pageId] === undefined)),
    };
  }, [artwork, isActive, isError, isFetching, pageIdsKey, painted]);
}

export function useArtworkPageThumbnails(
  artworkId: string | number | null | undefined,
  pageIds?: readonly number[],
) {
  const id = artworkId == null ? Number.NaN : Number(artworkId);
  const { data: response } = useQuery({
    ...artworkTextureQueryOptions(id),
    enabled: pageIds === undefined && Number.isFinite(id),
  });
  const artworkPages = response?.data?.pages;
  const allPageIds = useMemo(() => (artworkPages ?? []).map((page) => page.id), [artworkPages]);
  const { textures, isLoading } = useArtworkPageTextures(
    artworkId,
    pageIds ?? allPageIds,
    ARTWORK_PAGE_THUMBNAIL_SIDE,
  );
  return useMemo(() => {
    const thumbnails: Record<number, string> = {};
    for (const [pageId, texture] of Object.entries(textures)) {
      if (texture) thumbnails[Number(pageId)] = texture.url;
    }
    return { thumbnails, isLoading };
  }, [isLoading, textures]);
}
