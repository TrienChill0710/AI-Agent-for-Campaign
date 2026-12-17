'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useArtworkPageTextures } from '@/hooks/artwork/useArtworkPageTextures';
import type { ArtworkPageTexture } from '@/hooks/artwork/useArtworkTextureUrl';
import {
  getCachedImage,
  type ImageSize,
  loadImageKeepingRemoteOnly,
  loadImageSize,
} from '@/lib/artwork/imageCache';
import {
  type CampaignSlotArtwork,
  firstArtworkPageId,
  otherArtworkPageIds,
  slotArtworkByPage,
  slotArtworkPending,
} from '@/lib/campaign/campaignSlotPages';
import type { CampaignArtworkPage, CampaignSlotPages } from '@/types/campaign.types';
import { useArtworkPages } from './useArtworkPages';

type LoadedImages = ReadonlyMap<string, HTMLImageElement | null>;

const NO_LOADED_IMAGES: LoadedImages = new Map();

export interface CampaignFirstPage {
  pageId: number | null;
  texture: ArtworkPageTexture | null | undefined;
}

export function useCampaignFirstPage(
  artworkId: string | number | null | undefined,
  pages: readonly CampaignArtworkPage[],
  pageIds: CampaignSlotPages,
  fallbackUrl: string | undefined,
): CampaignFirstPage {
  const pageId = firstArtworkPageId(pages);
  const isUsed = pageId != null && Object.values(pageIds).includes(pageId);
  const { textures } = useArtworkPageTextures(artworkId, isUsed && pageId != null ? [pageId] : []);
  const painted = pageId == null ? undefined : textures[pageId];
  const [fallback, setFallback] = useState<{ url: string; size: ImageSize | null } | null>(null);
  const failedUrl = painted === null && fallbackUrl ? fallbackUrl : null;

  useEffect(() => {
    if (!failedUrl) return;
    let cancelled = false;
    void loadImageSize(failedUrl).then((size) => {
      if (!cancelled) setFallback({ url: failedUrl, size });
    });
    return () => {
      cancelled = true;
    };
  }, [failedUrl]);

  return useMemo(() => {
    if (painted !== null) return { pageId, texture: painted };
    if (!failedUrl) return { pageId, texture: null };
    if (fallback?.url !== failedUrl) return { pageId, texture: undefined };
    const size = fallback.size;
    return {
      pageId,
      texture: size
        ? {
            url: failedUrl,
            pageWidth: size.width,
            pageHeight: size.height,
            textureWidth: size.width,
            textureHeight: size.height,
          }
        : null,
    };
  }, [fallback, failedUrl, pageId, painted]);
}

export function useCampaignSlotArtworkUrls(
  artworkId: string | number | null | undefined,
  knownPages: readonly CampaignArtworkPage[],
  pageIds: CampaignSlotPages,
  firstPageUrl: string | undefined,
  firstPage?: CampaignFirstPage,
): CampaignSlotArtwork<string> {
  const { pages: fetchedPages, isFetched, isLoading } = useArtworkPages(artworkId);
  const pages = isFetched ? fetchedPages : knownPages;
  const isPagesPending = !isFetched && isLoading && knownPages.length === 0;
  const otherPageIds = useMemo(() => otherArtworkPageIds(pageIds, pages), [pageIds, pages]);
  const { textures } = useArtworkPageTextures(artworkId, otherPageIds);
  return useMemo(() => {
    if (isPagesPending) return slotArtworkPending(pageIds);
    const urls: Record<number, string | null> = {};
    for (const pageId of otherPageIds) {
      const texture = textures[pageId];
      if (texture !== undefined) urls[pageId] = texture?.url ?? null;
    }
    const isFirstPageUnavailable = firstPage?.texture === null;
    return slotArtworkByPage(pageIds, pages, isFirstPageUnavailable ? null : firstPageUrl, urls);
  }, [firstPage?.texture, firstPageUrl, isPagesPending, otherPageIds, pageIds, pages, textures]);
}

export function useCampaignSlotArtworkImages(
  artworkUrl: string | undefined,
  slotArtworkUrls?: CampaignSlotArtwork<string>,
) {
  const [loaded, setLoaded] = useState(NO_LOADED_IMAGES);
  const requestedRef = useRef(new Set<string>());

  useEffect(() => {
    const urls = new Set<string>();
    for (const url of [artworkUrl, ...Object.values(slotArtworkUrls ?? {})]) {
      if (url) urls.add(url);
    }
    const requested = requestedRef.current;
    for (const url of requested) {
      if (!urls.has(url)) requested.delete(url);
    }
    setLoaded((prev) => {
      const kept = [...prev].filter(([url]) => urls.has(url));
      return kept.length === prev.size ? prev : new Map(kept);
    });
    for (const url of urls) {
      if (requested.has(url) || getCachedImage(url)) continue;
      requested.add(url);
      const keep = (image: HTMLImageElement | null) =>
        setLoaded((prev) => (requested.has(url) ? new Map(prev).set(url, image) : prev));
      loadImageKeepingRemoteOnly(url).then(keep, () => keep(null));
    }
  }, [artworkUrl, slotArtworkUrls]);

  return useMemo(() => {
    const imageOf = (url: string | null | undefined) => {
      if (!url) return url === null ? null : undefined;
      const image = loaded.get(url);
      return image === undefined ? getCachedImage(url) : image;
    };
    const slotArtworkImages: Record<string, HTMLImageElement | null | undefined> = {};
    for (const [slotKey, url] of Object.entries(slotArtworkUrls ?? {})) {
      slotArtworkImages[slotKey] = imageOf(url);
    }
    return { artworkImage: imageOf(artworkUrl) ?? undefined, slotArtworkImages };
  }, [artworkUrl, loaded, slotArtworkUrls]);
}
