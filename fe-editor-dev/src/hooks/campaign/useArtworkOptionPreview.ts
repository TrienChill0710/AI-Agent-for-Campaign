'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { personalizationFontEntriesOf } from '@makeit-pod/core/artwork/layers/personalization';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import type { OptionPreviewValues } from '@makeit-pod/core/personalization/preview';
import type { CampaignOption } from '@makeit-pod/core/personalization/options/types';
import { renderArtworkTexture } from '@/lib/artwork/artworkTexture';
import { measurePreviewSource } from '@/lib/artwork/previewSource';
import { isRenderableVectorSource } from '@/lib/artwork/vectorRasterize';
import {
  boardOfLayout,
  selectedLayoutIdOf,
  withBoardLayoutValue,
} from '@/lib/campaign/campaignPageLayout';
import { optionsOfPage } from '@/lib/campaign/campaignPageOrder';
import {
  applyPreviewLayerStates,
  listPreviewSources,
  type PreviewSource,
  type PreviewSourceInfo,
  type PreviewSourceSizes,
  previewLayoutOf,
} from '@/lib/personalization/previewLayout';
import { optionHighlightIds } from '@/lib/personalization/optionLayers';
import { type PreviewLayerStates, previewLayerStateOf } from '@/lib/personalization/previewValues';
import { getFontEntry, registerFont } from '@/stores/artwork/fontRegistryStore';
import type { ArtworkPreviewPage } from './useArtworkPreviewSources';

const PREVIEW_TEXTURE_SIDE = 1024;
const NO_STATES: PreviewLayerStates = new Map();
const NO_VALUES: OptionPreviewValues = {};
const NO_IMAGES: Record<number, string> = {};

export interface PreviewLayoutPeek {
  pageId: number;
  layoutId: number;
}

interface ArtworkPageOptionPreviewOptions {
  pageIds: readonly number[];
  keepBackground?: boolean;
  peek?: PreviewLayoutPeek | null;
}

export function pageBoardOf(
  page: ArtworkPreviewPage,
  pages: readonly ArtworkPreviewPage[],
  options: CampaignOption[] | null,
  values: OptionPreviewValues,
  peek?: PreviewLayoutPeek | null,
): ArtworkLayoutItem | null {
  const layoutId =
    peek?.pageId === page.id
      ? peek.layoutId
      : options && selectedLayoutIdOf(options, values, page.id, pages);
  return boardOfLayout(page.boards, layoutId ?? null) ?? page.previewBoard;
}

interface PreviewJob {
  pageId: number;
  board: ArtworkLayoutItem;
  layerIds: string[] | null;
  keepBackground: boolean;
  isTransparent?: boolean;
  states: PreviewLayerStates;
  signature: string;
}

interface RenderedPreview {
  board: ArtworkLayoutItem;
  signature: string;
  url: string;
}

const statesKeyOf = (states: PreviewLayerStates) =>
  JSON.stringify([...states.entries()].sort(([a], [b]) => a.localeCompare(b)));

async function measurePreviewSources(sources: PreviewSource[]): Promise<PreviewSourceSizes> {
  const sizes = new Map<string, PreviewSourceInfo>();
  await Promise.all(
    sources.map(async ({ src, mayBeVector }) => {
      const isVector = mayBeVector && (await isRenderableVectorSource(src));
      sizes.set(src, { isVector, size: await measurePreviewSource(isVector, src) });
    }),
  );
  return sizes;
}

function registerPreviewFonts(states: PreviewLayerStates) {
  for (const state of states.values()) {
    if (state.hidden) continue;
    for (const entry of personalizationFontEntriesOf(state.values)) {
      if (!getFontEntry(entry.family)) registerFont(entry);
    }
  }
}

async function renderPreview({
  board,
  layerIds,
  keepBackground,
  isTransparent,
  states,
}: PreviewJob): Promise<string> {
  const base = keepBackground
    ? board
    : previewLayoutOf(board, layerIds && new Set(layerIds), isTransparent);
  registerPreviewFonts(states);
  const sizes = await measurePreviewSources(listPreviewSources(base, states));
  const { canvas } = await renderArtworkTexture(applyPreviewLayerStates(base, states, sizes), {
    width: PREVIEW_TEXTURE_SIDE,
    height: PREVIEW_TEXTURE_SIDE,
  });
  return canvas.toDataURL('image/png');
}

function useRenderedPreviews(jobs: PreviewJob[], isExact = false): Record<number, string> {
  const [rendered, setRendered] = useState<Record<number, RenderedPreview>>({});
  const renderedRef = useRef(rendered);
  renderedRef.current = rendered;
  const chainRef = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    const wanted = new Set(jobs.map((job) => job.pageId));
    setRendered((prev) =>
      Object.keys(prev).every((id) => wanted.has(Number(id)))
        ? prev
        : Object.fromEntries(Object.entries(prev).filter(([id]) => wanted.has(Number(id)))),
    );
    const pending = jobs.filter((job) => {
      const current = renderedRef.current[job.pageId];
      return current?.board !== job.board || current.signature !== job.signature;
    });
    if (pending.length === 0) return;
    let cancelled = false;
    const store = (job: PreviewJob, url: string) =>
      setRendered((prev) => ({
        ...prev,
        [job.pageId]: { board: job.board, signature: job.signature, url },
      }));
    const run = async () => {
      for (const job of pending) {
        if (cancelled) return;
        try {
          const url = await renderPreview(job);
          if (!cancelled) store(job, url);
        } catch (error) {
          console.error('Failed to render option preview:', error);
          if (!cancelled) store(job, '');
        }
      }
    };
    chainRef.current = chainRef.current.then(run);
    return () => {
      cancelled = true;
    };
  }, [jobs]);

  return useMemo(() => {
    const images: Record<number, string> = {};
    for (const [pageId, { url, signature }] of Object.entries(rendered)) {
      const job = jobs.find((item) => item.pageId === Number(pageId));
      if (job && (!isExact || job.signature === signature)) images[Number(pageId)] = url;
    }
    return Object.keys(images).length === 0 ? NO_IMAGES : images;
  }, [isExact, jobs, rendered]);
}

export function useArtworkPageOptionPreviews(
  pages: readonly ArtworkPreviewPage[],
  options: CampaignOption[] | null,
  values: OptionPreviewValues = NO_VALUES,
  { pageIds, keepBackground = false, peek = null }: ArtworkPageOptionPreviewOptions,
): Record<number, string> {
  const pageIdsKey = [...new Set(pageIds)].join(',');

  const jobs = useMemo<PreviewJob[]>(
    () =>
      (pageIdsKey ? pageIdsKey.split(',').map(Number) : []).flatMap((pageId) => {
        const page = pages.find((item) => item.id === pageId);
        const board = page && pageBoardOf(page, pages, options, values, peek);
        if (!page || !board) return [];
        const pageOptions = options && optionsOfPage(options, pageId, pages);
        const states = pageOptions
          ? previewLayerStateOf(
              board.id,
              page.sources,
              pageOptions,
              withBoardLayoutValue(pageOptions, values, board.id),
            )
          : NO_STATES;
        const signature = `${board.id}|${keepBackground}|${statesKeyOf(states)}`;
        return [{ pageId, board, layerIds: null, keepBackground, states, signature }];
      }),
    [keepBackground, options, pageIdsKey, pages, peek, values],
  );

  return useRenderedPreviews(jobs);
}

interface LayerHighlightTarget {
  pageId: number | null;
  sourceElementId: string | null | undefined;
  peek?: PreviewLayoutPeek | null;
}

export function useArtworkLayerHighlight(
  pages: readonly ArtworkPreviewPage[],
  options: CampaignOption[] | null,
  values: OptionPreviewValues,
  { pageId, sourceElementId, peek = null }: LayerHighlightTarget,
): string {
  const jobs = useMemo<PreviewJob[]>(() => {
    const page = pages.find((item) => item.id === pageId);
    const board = page && pageBoardOf(page, pages, options, values, peek);
    const layerId =
      board &&
      page.sources.find((item) => item.id === sourceElementId)?.placements[board.id]?.layerId;
    if (!page || !board || !layerId || !options) return [];
    const pageOptions = optionsOfPage(options, page.id, pages);
    const states = previewLayerStateOf(
      board.id,
      page.sources,
      pageOptions,
      withBoardLayoutValue(pageOptions, values, board.id),
    );
    return [
      {
        pageId: page.id,
        board,
        layerIds: optionHighlightIds(board.layers ?? [], layerId),
        keepBackground: false,
        isTransparent: true,
        states,
        signature: `${board.id}|${layerId}|${statesKeyOf(states)}`,
      },
    ];
  }, [options, pageId, pages, peek, sourceElementId, values]);

  const images = useRenderedPreviews(jobs, true);
  return (pageId != null && images[pageId]) || '';
}
