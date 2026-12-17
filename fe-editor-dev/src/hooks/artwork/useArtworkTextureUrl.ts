'use client';

import { type QueryClient, useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import type { ArtworkPageDocument } from '@makeit-pod/core/artwork/pages/artworkPages';
import { responseToPages } from '@makeit-pod/core/artwork/serialization/artworkPagesApiAdapter';
import { artworkControllerFindOneOptions } from '@/lib/api/@tanstack/react-query.gen';
import { renderArtworkTexture } from '@/lib/artwork/artworkTexture';
import type { ArtworkResponseDto } from '@/lib/api/types.gen';
import { toCoreArtworkResponse } from '@/lib/artwork/core-dto-word-search-shim';
import { artworkLayerSet } from '@/lib/artwork/layerSet';
import { pageThumbnailLayout } from '@/lib/artwork/pageThumbnailLayout';
import { prepareRuntimePluginsFor } from '@/lib/artwork/runtimePlugins/prepare';
import { withTimeout } from '@/lib/artwork/runtimePlugins/source';

/** Longest side of the artwork image put on mockups in the campaign steps. */
export const ARTWORK_TEXTURE_SIDE = 1024;
export const ARTWORK_PAGE_THUMBNAIL_SIDE = 128;
/**
 * How long a fetched artwork is reused: the campaign steps mount this hook several times
 * (step 3, the page preview, Edit) after picking the artwork has fetched it. Every save in
 * the editor marks the query stale.
 */
export const ARTWORK_TEXTURE_STALE_MS = 5 * 60_000;

export type ArtworkResponse = ArtworkResponseDto;

export interface ArtworkPageTexture {
  url: string;
  pageWidth: number;
  pageHeight: number;
  textureWidth: number;
  textureHeight: number;
}

export const artworkTextureQueryOptions = (id: number) => ({
  ...artworkControllerFindOneOptions({ path: { id } }),
  staleTime: ARTWORK_TEXTURE_STALE_MS,
});

const parsedPages = new WeakMap<ArtworkResponse, Promise<ArtworkPageDocument[]>>();
/** One paint per fetched artwork, page and size, shared by every mounted hook. */
const textures = new WeakMap<ArtworkResponse, Map<string, Promise<ArtworkPageTexture | null>>>();
/** The finished paints, so a hook mounted later starts on the image, not the fallback. */
const painted = new WeakMap<ArtworkResponse, Map<string, ArtworkPageTexture | null>>();
const PAINT_TIMEOUT_MS = 30_000;

interface PaintJob {
  side: number;
  run: () => Promise<void>;
}

const paintJobs: PaintJob[] = [];
let isPainting = false;

function runNextPaintJob() {
  if (isPainting || paintJobs.length === 0) return;
  let next = 0;
  for (let index = 1; index < paintJobs.length; index += 1) {
    if (paintJobs[index].side > paintJobs[next].side) next = index;
  }
  const [job] = paintJobs.splice(next, 1);
  isPainting = true;
  void job.run().finally(() => {
    isPainting = false;
    runNextPaintJob();
  });
}

function firstPageIdOf(artwork: ArtworkResponse): number | null {
  const [first] = [...(artwork.pages ?? [])].sort(
    (a, b) => a.sortOrder - b.sortOrder || a.id - b.id,
  );
  return first?.id ?? null;
}

const textureKeyOf = (artwork: ArtworkResponse, pageId: number | null, side: number) =>
  `${pageId ?? firstPageIdOf(artwork) ?? ''}@${side}`;

function entriesOf<T>(store: WeakMap<ArtworkResponse, Map<string, T>>, artwork: ArtworkResponse) {
  let entries = store.get(artwork);
  if (!entries) {
    entries = new Map();
    store.set(artwork, entries);
  }
  return entries;
}

function pagesOf(artwork: ArtworkResponse): Promise<ArtworkPageDocument[]> {
  let pages = parsedPages.get(artwork);
  if (!pages) {
    // The runtime plugin versions the artwork pins load first: reading its layers is synchronous.
    pages = prepareRuntimePluginsFor([artwork]).then(() =>
      responseToPages(artworkLayerSet, toCoreArtworkResponse(artwork)),
    );
    pages.catch(() => parsedPages.delete(artwork));
    parsedPages.set(artwork, pages);
  }
  return pages;
}

export function paintedArtworkPageTexture(
  artwork: ArtworkResponse,
  pageId: number | null,
  side = ARTWORK_TEXTURE_SIDE,
): ArtworkPageTexture | null | undefined {
  return painted.get(artwork)?.get(textureKeyOf(artwork, pageId, side));
}

export function paintArtworkPageTexture(
  artwork: ArtworkResponse,
  pageId: number | null,
  side = ARTWORK_TEXTURE_SIDE,
): Promise<ArtworkPageTexture | null> {
  const key = textureKeyOf(artwork, pageId, side);
  const paints = entriesOf(textures, artwork);
  const cached = paints.get(key);
  if (cached) return cached;
  const render = async (): Promise<ArtworkPageTexture | null> => {
    const pages = await pagesOf(artwork);
    const page = pageId == null ? pages[0] : pages.find((item) => item.id === pageId);
    const board = pageThumbnailLayout(page?.layoutItems ?? []);
    if (!board) return null;
    const { canvas } = await renderArtworkTexture(board, { width: side, height: side });
    return {
      url: canvas.toDataURL('image/png'),
      pageWidth: board.width,
      pageHeight: board.height,
      textureWidth: canvas.width,
      textureHeight: canvas.height,
    };
  };
  const paint = new Promise<ArtworkPageTexture | null>((resolve) => {
    const settle = (texture: ArtworkPageTexture | null, failed: boolean) => {
      if (failed) paints.delete(key);
      entriesOf(painted, artwork).set(key, texture);
      resolve(texture);
    };
    paintJobs.push({
      side,
      run: () =>
        withTimeout(render(), 'Artwork page texture', PAINT_TIMEOUT_MS).then(
          (texture) => settle(texture, false),
          (error: unknown) => {
            console.error('Failed to paint artwork page texture:', error);
            settle(null, true);
          },
        ),
    });
  });
  paints.set(key, paint);
  runNextPaintJob();
  return paint;
}

async function fetchArtwork(
  queryClient: QueryClient,
  artworkId: string | number,
): Promise<ArtworkResponse | undefined> {
  const id = Number(artworkId);
  if (!Number.isFinite(id)) return undefined;
  const response = await queryClient.fetchQuery(artworkTextureQueryOptions(id));
  return response?.data;
}

export async function fetchArtworkTextureUrl(
  queryClient: QueryClient,
  artworkId: string | number,
  fallback?: string | null,
): Promise<string | undefined> {
  const artwork = await fetchArtwork(queryClient, artworkId);
  const texture = artwork ? await paintArtworkPageTexture(artwork, null) : null;
  return texture?.url ?? fallback ?? undefined;
}

export async function fetchArtworkPageSummaries(
  queryClient: QueryClient,
  artworkId: string | number,
): Promise<NonNullable<ArtworkResponse['pages']>> {
  const artwork = await fetchArtwork(queryClient, artworkId);
  return artwork?.pages ?? [];
}

export async function fetchArtworkPageTextures(
  queryClient: QueryClient,
  artworkId: string | number,
  pageIds: readonly number[],
): Promise<Record<number, ArtworkPageTexture | null>> {
  const artwork = await fetchArtwork(queryClient, artworkId);
  const result: Record<number, ArtworkPageTexture | null> = {};
  for (const pageId of pageIds) {
    result[pageId] = artwork
      ? ((await paintArtworkPageTexture(artwork, pageId)) ??
        (await paintArtworkPageTexture(artwork, pageId)))
      : null;
  }
  return result;
}

/**
 * An artwork as an image to put on mockups: the layout of {@link pageThumbnailLayout} baked and painted as the render
 * server prints it (`renderArtworkTexture`), not the stored thumbnail (which the editor does
 * not make). `fallback` (the thumbnail) is returned until the image is ready, or when the
 * artwork has no board.
 */
export function useArtworkTextureUrl(
  artworkId: string | number | null | undefined,
  fallback?: string | null,
): string | undefined {
  const id = artworkId == null ? Number.NaN : Number(artworkId);
  const { data: response } = useQuery({
    ...artworkTextureQueryOptions(id),
    enabled: Number.isFinite(id),
  });
  const artwork = response?.data;
  const [url, setUrl] = useState<string | null>(() =>
    artwork ? (paintedArtworkPageTexture(artwork, null)?.url ?? null) : null,
  );

  useEffect(() => {
    setUrl(artwork ? (paintedArtworkPageTexture(artwork, null)?.url ?? null) : null);
    if (!artwork) return;
    let cancelled = false;
    void paintArtworkPageTexture(artwork, null).then((texture) => {
      if (!cancelled) setUrl(texture?.url ?? null);
    });
    return () => {
      cancelled = true;
    };
  }, [artwork]);

  return url ?? fallback ?? undefined;
}
